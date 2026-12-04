package com.example.pandatribe.services;

import com.example.pandatribe.feign.contracts.EveInteractor;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryEntity;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryId;
import com.example.pandatribe.models.dbmodels.market.MarketOrderEntity;
import com.example.pandatribe.models.market.EveMarketGroup;
import com.example.pandatribe.models.market.ItemPrice;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.example.pandatribe.models.market.MarketPriceData;
import com.example.pandatribe.models.market.MarketType;
import com.example.pandatribe.repositories.interfaces.EveMarketGroupsRepository;
import com.example.pandatribe.repositories.interfaces.EveTypesRepository;
import com.example.pandatribe.repositories.interfaces.MarketHistoryRepository;
import com.example.pandatribe.repositories.interfaces.MarketOrderRepository;
import com.example.pandatribe.services.contracts.MarketService;
import lombok.AllArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class MarketServiceImpl implements MarketService {
    private static final Logger LOGGER = LoggerFactory.getLogger(MarketServiceImpl.class);
    private static final int ORDER_CACHE_MINUTES = 15;
    private final EveInteractor eveInteractor;
    private final MarketOrderRepository marketOrderRepository;
    private final MarketHistoryRepository marketHistoryRepository;
    private final MarketOrderRefresher marketOrderRefresher;
    private final EveTypesRepository eveTypesRepository;
    private final EveMarketGroupsRepository eveMarketGroupsRepository;
    // Fixed lock striping: bounded memory, and a key always maps to the same lock (no remove() race).
    // ponytail: 64 stripes means unrelated types occasionally wait on each other; raise if that shows up.
    private final ReentrantLock[] orderRefreshLocks = initLocks(64);  //NOSONAR
    // Remembers type/region pairs ESI returned no orders for, so empty markets aren't refetched every call
    private final Cache<String, Boolean> emptyOrderBooks = Caffeine.newBuilder()  //NOSONAR
            .expireAfterWrite(ORDER_CACHE_MINUTES, TimeUnit.MINUTES)
            .maximumSize(100_000)
            .build();
    public static final String DATA_SOURCE = "tranquility";

    @Override
    public BigDecimal getItemPriceByOrderTypeFromOrders(String orderType, List<MarketOrderEntity> orders, Long locationId) {
        if ("buy".equals(orderType)) {
            return orders.stream()
                    .filter(o -> Objects.equals(o.getLocationId(), locationId))
                    .filter(o -> Boolean.TRUE.equals(o.getIsBuyOrder()))
                    .map(MarketOrderEntity::getPrice).max(BigDecimal::compareTo)
                    .orElse(BigDecimal.ZERO);
        }
        return orders.stream()
                .filter(o -> Objects.equals(o.getLocationId(), locationId))
                .filter(o -> Boolean.FALSE.equals(o.getIsBuyOrder()))
                .map(MarketOrderEntity::getPrice)
                .sorted()
                .findFirst()
                .orElse(BigDecimal.ZERO);
    }

    @Override
    @Cacheable("cacheMarketPrices")
    public List<MarketPriceData> getMarketPriceData() {
        List<MarketPriceData> marketPriceDataList = eveInteractor.getMarketPrices();
        LOGGER.info("All market prices data is obtained: {}", !marketPriceDataList.isEmpty());
        return marketPriceDataList;
    }

    @Override
    @Cacheable(value = "cacheMarketTypes", cacheManager = "marketTypesCacheManager")
    public List<MarketType> getMarketTypes() {
        List<MarketType> types = eveInteractor.getMarketTypes();
        List<Integer> ids = types.stream().map(MarketType::getTypeId).collect(Collectors.toList());
        Set<Integer> validIds = eveTypesRepository.findPublishedMarketTypeIds(ids);
        List<MarketType> filtered = types.stream()
                .filter(t -> validIds.contains(t.getTypeId()))
                .collect(Collectors.toList());
        LOGGER.info("Market type index cached: {} types ({} removed by SDE published filter)",
                filtered.size(), types.size() - filtered.size());
        return filtered;
    }

    @Override
    public List<MarketOrderEntity> getMarketOrdersFromDb(Integer typeId, Integer regionId) {
        return marketOrderRepository.findByTypeIdAndRegionId(typeId, regionId);
    }

    @Override
    public List<MarketOrderEntity> getMarketOrders(Integer typeId, Integer regionId) {
        // Optimistic read — no lock needed if cache is fresh
        if (isFresh(marketOrderRepository.findTopByTypeIdAndRegionIdOrderByFetchedAtDesc(typeId, regionId))) {
            return marketOrderRepository.findByTypeIdAndRegionId(typeId, regionId);
        }

        String key = typeId + "_" + regionId;
        if (emptyOrderBooks.getIfPresent(key) != null) {
            return List.of();
        }

        // Only one thread refreshes a given typeId+regionId at a time
        ReentrantLock lock = lockFor(key);
        lock.lock();
        try {
            // Double-check after acquiring lock — another thread may have just refreshed
            if (isFresh(marketOrderRepository.findTopByTypeIdAndRegionIdOrderByFetchedAtDesc(typeId, regionId))) {
                LOGGER.info("Returning DB-cached orders for typeId={} regionId={}", typeId, regionId);
                return marketOrderRepository.findByTypeIdAndRegionId(typeId, regionId);
            }

            LOGGER.info("Fetching orders from ESI for typeId={} regionId={}", typeId, regionId);
            List<ItemPrice> esiOrders = eveInteractor.getMarketOrders(typeId, regionId);
            LocalDateTime now = LocalDateTime.now();

            List<MarketOrderEntity> entities = esiOrders.stream()
                    .map(ip -> MarketOrderEntity.builder()
                            .orderId(Long.parseLong(ip.getOrderId()))
                            .typeId(ip.getTypeId())
                            .regionId(regionId)
                            .isBuyOrder(ip.getIsBuyOrder())
                            .price(ip.getPrice())
                            .volumeRemain(ip.getVolumeRemain())
                            .volumeTotal(ip.getVolumeTotal())
                            .minVolume(ip.getMinVolume())
                            .issued(ip.getIssued())
                            .duration(ip.getDuration())
                            .locationId(ip.getLocationId())
                            .range(ip.getRange())
                            .fetchedAt(now)
                            .build())
                    .collect(Collectors.toList());

            if (entities.isEmpty()) {
                emptyOrderBooks.put(key, Boolean.TRUE);
            }
            // Run delete+insert with READ_COMMITTED isolation to avoid InnoDB gap-lock deadlocks
            List<MarketOrderEntity> saved = marketOrderRefresher.refresh(typeId, regionId, entities);
            LOGGER.info("Cached {} orders for typeId={} regionId={}", saved.size(), typeId, regionId);
            return saved;
        } finally {
            lock.unlock();
        }
    }

    private static ReentrantLock[] initLocks(int count) {
        ReentrantLock[] locks = new ReentrantLock[count];
        for (int i = 0; i < count; i++) {
            locks[i] = new ReentrantLock();
        }
        return locks;
    }

    private boolean isFresh(Optional<MarketOrderEntity> latest) {
        return latest.isPresent()
                && latest.get().getFetchedAt().isAfter(LocalDateTime.now().minusMinutes(ORDER_CACHE_MINUTES));
    }

    // No @Transactional: the ESI call must not hold a DB transaction open; saveAll runs in its own.
    @Override
    public List<MarketHistoryEntity> getMarketHistory(Integer typeId, Integer regionId) {
        List<MarketHistoryEntity> dbHistory = marketHistoryRepository
                .findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(typeId, regionId);
        if (isHistoryFresh(dbHistory)) {
            return dbHistory;
        }

        // Two requests for the same cold item would both insert the same (type, region, date) rows
        ReentrantLock lock = lockFor("history_" + typeId + "_" + regionId);
        lock.lock();
        try {
            dbHistory = marketHistoryRepository.findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(typeId, regionId);
            if (isHistoryFresh(dbHistory)) {
                return dbHistory; // another thread filled it while we waited
            }
            LocalDate latestDate = dbHistory.isEmpty() ? null : dbHistory.get(dbHistory.size() - 1).getId().getDate();

            List<MarketHistoryEntity> newEntries = eveInteractor.getMarketHistory(regionId, typeId).stream()
                    .filter(h -> latestDate == null || h.getDate().isAfter(latestDate))
                    .map(h -> MarketHistoryEntity.builder()
                            .id(new MarketHistoryId(typeId, regionId, h.getDate()))
                            .average(h.getAverage())
                            .highest(h.getHighest())
                            .lowest(h.getLowest())
                            .volume(h.getVolume())
                            .orderCount(h.getOrderCount())
                            .build())
                    .collect(Collectors.toList());
            if (newEntries.isEmpty()) {
                return dbHistory;
            }
            marketHistoryRepository.saveAll(newEntries);
            LOGGER.info("Saved {} history entries for typeId={} regionId={}", newEntries.size(), typeId, regionId);
            return marketHistoryRepository.findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(typeId, regionId);
        } finally {
            lock.unlock();
        }
    }

    /** ESI publishes yesterday's day at the latest, so history ending yesterday is complete. */
    private static boolean isHistoryFresh(List<MarketHistoryEntity> history) {
        return !history.isEmpty()
                && !history.get(history.size() - 1).getId().getDate().isBefore(LocalDate.now().minusDays(1));
    }

    private ReentrantLock lockFor(String key) {
        return orderRefreshLocks[Math.floorMod(key.hashCode(), orderRefreshLocks.length)];
    }

    @Override
    @Cacheable(cacheNames = "marketGroups", cacheManager = "staticDataCacheManager")
    public List<EveMarketGroup> getMarketGroups() {
        List<EveMarketGroup> groups = eveMarketGroupsRepository.findAll();
        LOGGER.info("Market group tree cached: {} groups", groups.size());
        return groups;
    }

    @Override
    public List<MarketType> getMarketGroupTypes(Integer marketGroupId) {
        return eveTypesRepository.findByMarketGroupIdAndPublishedTrueOrderByTypeNameAsc(marketGroupId).stream()
                .map(t -> new MarketType(t.getTypeId(), t.getTypeName()))
                .collect(Collectors.toList());
    }
}
