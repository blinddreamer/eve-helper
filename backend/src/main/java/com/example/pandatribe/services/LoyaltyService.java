package com.example.pandatribe.services;

import com.example.pandatribe.feign.contracts.EveInteractor;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryEntity;
import com.example.pandatribe.models.dbmodels.market.MarketOrderEntity;
import com.example.pandatribe.models.industry.blueprints.EveType;
import com.example.pandatribe.models.loyalty.EsiFaction;
import com.example.pandatribe.models.loyalty.LpOffer;
import com.example.pandatribe.models.universe.UniverseNameEntry;
import com.example.pandatribe.repositories.UniverseQueryRepository;
import com.example.pandatribe.repositories.interfaces.EveTypesRepository;
import com.example.pandatribe.services.contracts.MarketService;
import com.github.benmanes.caffeine.cache.AsyncCache;
import com.github.benmanes.caffeine.cache.Caffeine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.example.pandatribe.constants.EveConstants.DEFAULT_LOCATION_ID;
import static com.example.pandatribe.constants.EveConstants.DEFAULT_REGION_ID;

/**
 * NPC loyalty point stores. Every store's offers are held in memory (a few MB) and reloaded daily;
 * prices come from the same Jita 4-4 order and history tables the market pages use.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LoyaltyService {

    private static final int VOLUME_DAYS = 7;
    public static final int SEARCH_MIN_LENGTH = 3;
    // each match is priced like a store offer, so a search costs at most this many offers' worth of lookups
    public static final int SEARCH_LIMIT = 60;

    /** factionId and factionName are null for the few corporations the SDE puts in no faction. */
    public record Corporation(Integer corporationId, String name, Integer offerCount, Integer factionId, String factionName) {
    }

    public record StoreRef(Integer corporationId, String corporationName, Integer quantity, Long lpCost, Long iskCost, Long akCost) {
    }

    public record Item(Integer typeId, String name, Integer quantity, BigDecimal sellPrice) {
    }

    /**
     * Prices are per unit at Jita 4-4, null when there is no such order; dailyVolume is the last week's average.
     * akCost (Analysis Kredits) is a second currency, not ISK, so it can't be priced in.
     */
    public record PricedOffer(Integer offerId, Integer typeId, String name, Integer quantity, Long lpCost, Long iskCost, Long akCost,
                              boolean blueprint, BigDecimal sellPrice, BigDecimal buyPrice, Long dailyVolume,
                              List<Item> requiredItems) {
    }

    /** One offer found by search, with every store that has it (by name). */
    public record StoreOffer(PricedOffer offer, List<Corporation> stores) {
    }

    /** total counts matching offers; offers is empty when total is over SEARCH_LIMIT, so a vague search prices nothing. */
    public record SearchResult(int total, List<StoreOffer> offers) {
    }

    /** itemNames: every item an offer gives or asks for, named once a day so pages and searches never look names up. */
    private record Snapshot(List<Corporation> corporations, Map<Integer, List<LpOffer>> offers,
                            Map<Integer, List<StoreRef>> storesByType, Map<Integer, String> itemNames) {
    }

    private record Quote(BigDecimal sell, BigDecimal buy, Long dailyVolume) {
        static final Quote NONE = new Quote(null, null, null);
    }

    private final EveInteractor eveInteractor;
    private final MarketService marketService;
    private final EveTypesRepository eveTypesRepository;
    private final UniverseQueryRepository universeQueryRepository;

    private final AtomicReference<Snapshot> snapshot = new AtomicReference<>(new Snapshot(List.of(), Map.of(), Map.of(), Map.of()));
    // ponytail: 8 parallel ESI fetches when a store is priced cold; lower it if ESI starts throttling
    private final ExecutorService pricingPool = daemonPool(8, "lp-pricing");
    // Order books are cached 15 min in the DB already; this saves re-reading a few hundred of them per page view.
    // Async so a cold store's minute-long pricing never blocks lookups of other stores. Its own threads, because each
    // load waits on pricingPool and would otherwise hold one of the few threads of the shared ForkJoinPool.
    private final AsyncCache<Integer, List<PricedOffer>> priced = Caffeine.newBuilder()  //NOSONAR
            .expireAfterWrite(15, TimeUnit.MINUTES)
            .maximumSize(500)
            .executor(daemonPool(2, "lp-store"))
            .buildAsync();

    private static ExecutorService daemonPool(int threads, String name) {
        return Executors.newFixedThreadPool(threads, r -> {  //NOSONAR
            Thread t = new Thread(r, name);
            t.setDaemon(true);
            return t;
        });
    }

    @EventListener(ApplicationReadyEvent.class)
    public void loadOnStartup() {
        CompletableFuture.runAsync(this::refreshStores);
    }

    // Offers only change with game patches; once a day after downtime (11:00 UTC) is plenty
    @Scheduled(cron = "0 30 11 * * *", zone = "UTC")
    public void refreshStores() {
        try {
            Snapshot previous = snapshot.get();
            // 283 corporations: 8 at a time on pricingPool (idle while the stores load), about 4 s instead of 75
            Map<Integer, CompletableFuture<List<LpOffer>>> fetches = new LinkedHashMap<>();
            for (Integer corporationId : eveInteractor.getNpcCorporationIds()) {
                fetches.put(corporationId, CompletableFuture.supplyAsync(() -> fetchStore(corporationId, previous), pricingPool));
            }
            Map<Integer, List<LpOffer>> offers = new HashMap<>();
            fetches.forEach((corporationId, fetch) -> {
                List<LpOffer> storeOffers = fetch.join();
                if (!storeOffers.isEmpty()) {
                    offers.put(corporationId, storeOffers);
                }
            });
            if (offers.isEmpty()) {
                log.warn("No LP store offers loaded from ESI; keeping the previous {} stores", snapshot.get().offers().size());
                return;
            }
            Map<Integer, String> names = eveInteractor.resolveNames(new ArrayList<>(offers.keySet())).stream()
                    .collect(Collectors.toMap(UniverseNameEntry::getId, UniverseNameEntry::getName, (a, b) -> a));
            Map<Integer, String> itemNames = typeNames(typeIdsOf(offers.values().stream().flatMap(List::stream).toList()));
            snapshot.set(buildSnapshot(offers, names, loadFactions(offers.keySet()), itemNames));
            priced.synchronous().invalidateAll();
            log.info("LP stores loaded: {} corporations, {} offers", offers.size(),
                    offers.values().stream().mapToInt(List::size).sum());
        } catch (Exception e) {
            log.error("LP store refresh failed; keeping the previous {} stores", snapshot.get().offers().size(), e);
        }
    }

    /**
     * A corporation's offers; ESI answers [] for one without a store, so an exception is a real failure.
     * That gets one retry, then yesterday's offers, so a hiccup doesn't drop a store (and its page) for a day.
     */
    private List<LpOffer> fetchStore(Integer corporationId, Snapshot previous) {
        try {
            return eveInteractor.getLoyaltyOffers(corporationId);
        } catch (Exception first) {
            try {
                return eveInteractor.getLoyaltyOffers(corporationId);
            } catch (Exception e) {
                log.warn("Could not load the LP store of corporation {}: {}", corporationId, e.getMessage());
                return previous.offers().getOrDefault(corporationId, List.of());
            }
        }
    }

    /**
     * Each store corporation's faction (id and name): ids from the SDE's npcCorporations (ESI only knows
     * militias' factions), names from ESI. Grouping is a nicety, so a failed lookup leaves corporations ungrouped.
     */
    private Map<Integer, EsiFaction> loadFactions(Set<Integer> corporationIds) {
        Map<Integer, String> factionNames = new HashMap<>();
        Map<Integer, Integer> factionIds = Map.of();
        try {
            eveInteractor.getFactions().forEach(f -> factionNames.put(f.factionId(), f.name()));
            factionIds = universeQueryRepository.getNpcCorporationFactions();
        } catch (Exception e) {
            log.warn("Could not load NPC corporation factions: {}", e.getMessage());
        }
        Map<Integer, EsiFaction> factionOf = new HashMap<>();
        for (Integer corporationId : corporationIds) {
            Integer factionId = factionIds.get(corporationId);
            if (factionId != null) {
                factionOf.put(corporationId, new EsiFaction(factionId, factionNames.get(factionId)));
            }
        }
        return factionOf;
    }

    private static Snapshot buildSnapshot(Map<Integer, List<LpOffer>> offers, Map<Integer, String> names,
                                          Map<Integer, EsiFaction> factionOf, Map<Integer, String> itemNames) {
        Function<Integer, String> name = id -> names.getOrDefault(id, "Corporation " + id);
        List<Corporation> corporations = offers.entrySet().stream()
                .map(e -> {
                    EsiFaction f = factionOf.get(e.getKey());
                    return new Corporation(e.getKey(), name.apply(e.getKey()), e.getValue().size(),
                            f == null ? null : f.factionId(), f == null ? null : f.name());
                })
                .sorted(Comparator.comparing(Corporation::name))
                .toList();
        Map<Integer, List<StoreRef>> storesByType = new HashMap<>();
        offers.forEach((corporationId, storeOffers) -> storeOffers.forEach(o ->
                storesByType.computeIfAbsent(o.typeId(), k -> new ArrayList<>())
                        .add(new StoreRef(corporationId, name.apply(corporationId), o.quantity(), o.lpCost(), o.iskCost(), o.akCost()))));
        storesByType.values().forEach(refs -> refs.sort(Comparator.comparing(StoreRef::lpCost)));
        return new Snapshot(corporations, offers, storesByType, itemNames);
    }

    public List<Corporation> getCorporations() {
        return snapshot.get().corporations();
    }

    /** Which stores sell this item, cheapest in LP first. */
    public List<StoreRef> getStoresSelling(Integer typeId) {
        return snapshot.get().storesByType().getOrDefault(typeId, List.of());
    }

    public List<PricedOffer> getOffers(Integer corporationId) {
        Snapshot s = snapshot.get();
        List<LpOffer> offers = s.offers().get(corporationId);
        if (offers == null) {
            return List.of();
        }
        return priced.get(corporationId, id -> price(offers, s.itemNames())).join();
    }

    /** A store's offers with names but no prices: instant, for pages that render the store before prices arrive. */
    public List<PricedOffer> getCatalog(Integer corporationId) {
        Snapshot s = snapshot.get();
        List<LpOffer> offers = s.offers().get(corporationId);
        return offers == null ? List.of() : describe(offers, s.itemNames(), id -> Quote.NONE);
    }

    /** Offers in every store whose item name contains the query, priced like a store's offers. */
    public SearchResult search(String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (q.length() < SEARCH_MIN_LENGTH) {
            return new SearchResult(0, List.of());
        }
        Snapshot s = snapshot.get();
        Map<Integer, Corporation> corporations = s.corporations().stream()
                .collect(Collectors.toMap(Corporation::corporationId, c -> c));
        // Stores of one faction share most offers, and a shared offer id is the same offer everywhere:
        // one result per offer, listing its stores
        Map<Integer, LpOffer> matches = new LinkedHashMap<>();
        Map<Integer, List<Corporation>> stores = new HashMap<>();
        s.offers().forEach((corporationId, storeOffers) -> storeOffers.forEach(o -> {
            String name = s.itemNames().get(o.typeId());
            if (name != null && name.toLowerCase(Locale.ROOT).contains(q)) {
                matches.putIfAbsent(o.offerId(), o);
                stores.computeIfAbsent(o.offerId(), k -> new ArrayList<>()).add(corporations.get(corporationId));
            }
        }));
        if (matches.isEmpty() || matches.size() > SEARCH_LIMIT) {
            return new SearchResult(matches.size(), List.of());
        }
        List<StoreOffer> found = price(new ArrayList<>(matches.values()), s.itemNames()).stream()
                .map(o -> new StoreOffer(o, stores.get(o.offerId()).stream()
                        .sorted(Comparator.comparing(Corporation::name)).toList()))
                .toList();
        return new SearchResult(found.size(), found);
    }

    private List<PricedOffer> price(List<LpOffer> offers, Map<Integer, String> names) {
        Function<Integer, String> name = id -> names.getOrDefault(id, "Type " + id);

        // Blueprint copies aren't sold on the market, so there is nothing to look up for them
        Set<Integer> products = offers.stream().map(LpOffer::typeId)
                .filter(id -> !isBlueprint(name.apply(id))).collect(Collectors.toSet());
        Set<Integer> required = offers.stream().flatMap(o -> o.requiredItems().stream())
                .map(LpOffer.RequiredItem::typeId).collect(Collectors.toSet());
        Set<Integer> toQuote = new HashSet<>(products);
        toQuote.addAll(required);

        Map<Integer, CompletableFuture<Quote>> pending = toQuote.stream().collect(Collectors.toMap(id -> id,
                id -> CompletableFuture.supplyAsync(() -> quote(id, products.contains(id)), pricingPool)));
        return describe(offers, names, id -> pending.containsKey(id) ? pending.get(id).join() : Quote.NONE);
    }

    /** Every item an offer gives or asks for. */
    private static Set<Integer> typeIdsOf(List<LpOffer> offers) {
        Set<Integer> typeIds = new HashSet<>();
        offers.forEach(o -> {
            typeIds.add(o.typeId());
            o.requiredItems().forEach(r -> typeIds.add(r.typeId()));
        });
        return typeIds;
    }

    private static List<PricedOffer> describe(List<LpOffer> offers, Map<Integer, String> names, Function<Integer, Quote> quoteOf) {
        Function<Integer, String> name = id -> names.getOrDefault(id, "Type " + id);
        return offers.stream().map(o -> {
            Quote q = quoteOf.apply(o.typeId());
            List<Item> items = o.requiredItems().stream()
                    .map(r -> new Item(r.typeId(), name.apply(r.typeId()), r.quantity(), quoteOf.apply(r.typeId()).sell()))
                    .toList();
            return new PricedOffer(o.offerId(), o.typeId(), name.apply(o.typeId()), o.quantity(), o.lpCost(),
                    o.iskCost(), o.akCost(), isBlueprint(name.apply(o.typeId())), q.sell(), q.buy(), q.dailyVolume(), items);
        }).toList();
    }

    /** Item names from the SDE; items newer than the loaded SDE have no row in invTypes yet, so ESI names those. Daily. */
    private Map<Integer, String> typeNames(Set<Integer> typeIds) {
        Map<Integer, String> names = eveTypesRepository.findAllById(typeIds).stream()
                .collect(Collectors.toMap(EveType::getTypeId, EveType::getTypeName, (a, b) -> a, HashMap::new));
        List<Integer> missing = typeIds.stream().filter(id -> !names.containsKey(id)).toList();
        for (int i = 0; i < missing.size(); i += 1000) { // ESI's limit per call
            List<Integer> batch = missing.subList(i, Math.min(i + 1000, missing.size()));
            try {
                eveInteractor.resolveNames(batch).forEach(n -> names.put(n.getId(), n.getName()));
            } catch (Exception e) {
                log.warn("Could not resolve {} item names from ESI: {}", batch.size(), e.getMessage());
            }
        }
        return names;
    }

    /** Jita 4-4 best sell and buy; withVolume also reads the price history (which enrolls the item in the daily history update). */
    private Quote quote(Integer typeId, boolean withVolume) {
        try {
            List<MarketOrderEntity> orders = marketService.getMarketOrders(typeId, DEFAULT_REGION_ID);
            Long location = DEFAULT_LOCATION_ID.longValue();
            BigDecimal sell = nonZero(marketService.getItemPriceByOrderTypeFromOrders("sell", orders, location));
            BigDecimal buy = nonZero(marketService.getItemPriceByOrderTypeFromOrders("buy", orders, location));
            Long volume = withVolume ? dailyVolume(marketService.getMarketHistory(typeId, DEFAULT_REGION_ID)) : null;
            return new Quote(sell, buy, volume);
        } catch (Exception e) {
            log.warn("LP store price lookup failed for typeId={}: {}", typeId, e.getMessage());
            return Quote.NONE;
        }
    }

    /** Average units traded per day over the last week; days without trades have no history row and count as 0. */
    static Long dailyVolume(List<MarketHistoryEntity> history) {
        LocalDate since = LocalDate.now(ZoneOffset.UTC).minusDays(VOLUME_DAYS);
        long total = history.stream()
                .filter(h -> !h.getId().getDate().isBefore(since) && h.getVolume() != null)
                .mapToLong(MarketHistoryEntity::getVolume)
                .sum();
        return total / VOLUME_DAYS;
    }

    private static BigDecimal nonZero(BigDecimal price) {
        return price == null || price.signum() == 0 ? null : price;
    }

    private static boolean isBlueprint(String typeName) {
        return typeName.endsWith(" Blueprint");
    }
}
