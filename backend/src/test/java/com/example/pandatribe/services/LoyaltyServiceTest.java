package com.example.pandatribe.services;

import com.example.pandatribe.feign.contracts.EveInteractor;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryEntity;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryId;
import com.example.pandatribe.models.dbmodels.market.MarketOrderEntity;
import com.example.pandatribe.models.industry.blueprints.EveType;
import com.example.pandatribe.models.loyalty.EsiFaction;
import com.example.pandatribe.models.loyalty.LpOffer;
import com.example.pandatribe.models.universe.UniverseNameEntry;
import com.example.pandatribe.repositories.UniverseQueryRepository;
import com.example.pandatribe.repositories.interfaces.EveTypesRepository;
import com.example.pandatribe.services.contracts.MarketService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoyaltyServiceTest {
    private static final int STORE = 1000180;
    private static final int OTHER_STORE = 1000181;
    private static final int NO_STORE = 1000001;
    private static final int MODULE = 100;
    private static final int TAG = 200;
    private static final int BLUEPRINT = 300;
    private static final int MINMATAR = 500002;

    @Mock private EveInteractor eveInteractor;
    @Mock private MarketService marketService;
    @Mock private EveTypesRepository eveTypesRepository;
    @Mock private UniverseQueryRepository universeQueryRepository;
    @InjectMocks private LoyaltyService loyaltyService;

    private static LpOffer offer(int typeId, long lp, LpOffer.RequiredItem... required) {
        // as in ESI, the same item at the same price is one offer id in every store that has it
        return new LpOffer((int) (typeId * 100 + lp / 1000), typeId, 1, lp, 1000L, 0L, List.of(required));
    }

    private static UniverseNameEntry named(int id, String name) {
        UniverseNameEntry e = new UniverseNameEntry();
        e.setId(id);
        e.setName(name);
        return e;
    }

    private static EveType type(int id, String name) {
        EveType t = new EveType();
        t.setTypeId(id);
        t.setTypeName(name);
        return t;
    }

    @SuppressWarnings("unchecked") // the resolveNames argument
    private void loadStores() {
        when(eveInteractor.getNpcCorporationIds()).thenReturn(List.of(STORE, OTHER_STORE, NO_STORE));
        when(eveInteractor.getLoyaltyOffers(STORE)).thenReturn(List.of(
                offer(MODULE, 5000, new LpOffer.RequiredItem(TAG, 2)),
                offer(BLUEPRINT, 9000)));
        // a one-off ESI error is retried
        when(eveInteractor.getLoyaltyOffers(OTHER_STORE)).thenThrow(new RuntimeException("ESI 502"))
                .thenReturn(List.of(offer(MODULE, 3000), offer(BLUEPRINT, 9000)));
        when(eveInteractor.getLoyaltyOffers(NO_STORE)).thenReturn(List.of()); // ESI answers [] without a store
        // ESI names the corporations, and the blueprint, which is newer than the loaded SDE
        Map<Integer, String> esiNames = Map.of(STORE, "Zeta Corp", OTHER_STORE, "Alpha Corp", BLUEPRINT, "Navy Ship Blueprint");
        when(eveInteractor.resolveNames(any())).thenAnswer(call -> ((List<Integer>) call.getArgument(0)).stream()
                .filter(esiNames::containsKey).map(id -> named(id, esiNames.get(id))).toList());
        when(eveInteractor.getFactions()).thenReturn(List.of(new EsiFaction(MINMATAR, "Minmatar Republic")));
        // OTHER_STORE is in no faction in the SDE
        when(universeQueryRepository.getNpcCorporationFactions()).thenReturn(Map.of(STORE, MINMATAR, NO_STORE, MINMATAR));
        loyaltyService.refreshStores();
    }

    @Test
    void storesWithoutOffersAreSkippedAndListedByNameWithTheirFaction() {
        loadStores();

        assertThat(loyaltyService.getCorporations())
                .extracting(LoyaltyService.Corporation::name, LoyaltyService.Corporation::offerCount,
                        LoyaltyService.Corporation::factionName)
                .containsExactly(org.assertj.core.groups.Tuple.tuple("Alpha Corp", 2, null), // no faction
                        org.assertj.core.groups.Tuple.tuple("Zeta Corp", 2, "Minmatar Republic"));
    }

    @Test
    void aStoreEsiFailsTwiceForKeepsYesterdaysOffers() {
        loadStores();
        when(eveInteractor.getLoyaltyOffers(STORE)).thenThrow(new RuntimeException("ESI 502"));

        loyaltyService.refreshStores();

        assertThat(loyaltyService.getCorporations())
                .extracting(LoyaltyService.Corporation::name, LoyaltyService.Corporation::offerCount)
                .contains(org.assertj.core.groups.Tuple.tuple("Zeta Corp", 2));
    }

    @Test
    void storesSellingAnItemComeCheapestFirst() {
        loadStores();

        assertThat(loyaltyService.getStoresSelling(MODULE))
                .extracting(LoyaltyService.StoreRef::corporationName)
                .containsExactly("Alpha Corp", "Zeta Corp");
        assertThat(loyaltyService.getStoresSelling(12345)).isEmpty();
    }

    @Test
    void offersArePricedAtJitaAndBlueprintsAreNotLookedUp() {
        // the blueprint is newer than the loaded SDE, so its name has to come from ESI
        when(eveTypesRepository.findAllById(any())).thenReturn(List.of(type(MODULE, "Navy Module"), type(TAG, "Pirate Tag")));
        loadStores();
        List<MarketOrderEntity> moduleOrders = List.of(new MarketOrderEntity());
        List<MarketOrderEntity> tagOrders = List.of(); // nobody sells the tag
        when(marketService.getMarketOrders(MODULE, 10000002)).thenReturn(moduleOrders);
        when(marketService.getMarketOrders(TAG, 10000002)).thenReturn(tagOrders);
        when(marketService.getItemPriceByOrderTypeFromOrders(eq("sell"), eq(moduleOrders), anyLong())).thenReturn(new BigDecimal("2000000"));
        when(marketService.getItemPriceByOrderTypeFromOrders(eq("buy"), eq(moduleOrders), anyLong())).thenReturn(new BigDecimal("1500000"));
        when(marketService.getItemPriceByOrderTypeFromOrders(any(), eq(tagOrders), anyLong())).thenReturn(BigDecimal.ZERO);
        when(marketService.getMarketHistory(MODULE, 10000002)).thenReturn(List.of());

        List<LoyaltyService.PricedOffer> offers = loyaltyService.getOffers(STORE);

        LoyaltyService.PricedOffer module = offers.get(0);
        assertThat(module.sellPrice()).isEqualByComparingTo("2000000");
        assertThat(module.buyPrice()).isEqualByComparingTo("1500000");
        assertThat(module.requiredItems().get(0).name()).isEqualTo("Pirate Tag");
        assertThat(module.requiredItems().get(0).sellPrice()).isNull();
        LoyaltyService.PricedOffer blueprint = offers.get(1);
        assertThat(blueprint.name()).isEqualTo("Navy Ship Blueprint");
        assertThat(blueprint.blueprint()).isTrue();
        assertThat(blueprint.sellPrice()).isNull();
        verify(marketService, never()).getMarketOrders(eq(BLUEPRINT), anyInt());
        verify(marketService, never()).getMarketHistory(eq(TAG), anyInt()); // volume is for products only
    }

    @Test
    void searchFindsAnItemInEveryStoreThatSellsIt() {
        when(eveTypesRepository.findAllById(any())).thenReturn(List.of(
                type(MODULE, "Navy Module"), type(TAG, "Pirate Tag"), type(BLUEPRINT, "Navy Ship Blueprint")));
        loadStores();

        LoyaltyService.SearchResult result = loyaltyService.search("  navy MOD ");

        assertThat(result.total()).isEqualTo(2);
        assertThat(result.offers())
                .extracting(o -> o.offer().lpCost(), o -> o.stores().stream().map(LoyaltyService.Corporation::name).toList())
                .containsExactlyInAnyOrder(org.assertj.core.groups.Tuple.tuple(5000L, List.of("Zeta Corp")),
                        org.assertj.core.groups.Tuple.tuple(3000L, List.of("Alpha Corp")));
        // both stores have the same blueprint offer: one result, both stores, by name
        LoyaltyService.SearchResult blueprint = loyaltyService.search("ship blueprint");
        assertThat(blueprint.offers()).singleElement()
                .satisfies(o -> assertThat(o.stores()).extracting(LoyaltyService.Corporation::name)
                        .containsExactly("Alpha Corp", "Zeta Corp"));
        assertThat(loyaltyService.search("navy").total()).isEqualTo(3);
        assertThat(loyaltyService.search("Pirate Tag").total()).isZero(); // required items aren't offers
        assertThat(loyaltyService.search("na").offers()).isEmpty(); // too short to search
    }

    @Test
    void catalogNamesAStoresOffersWithoutPricingThem() {
        when(eveTypesRepository.findAllById(any())).thenReturn(List.of(
                type(MODULE, "Navy Module"), type(TAG, "Pirate Tag"), type(BLUEPRINT, "Navy Ship Blueprint")));
        loadStores();

        List<LoyaltyService.PricedOffer> catalog = loyaltyService.getCatalog(STORE);

        assertThat(catalog).extracting(LoyaltyService.PricedOffer::name).containsExactly("Navy Module", "Navy Ship Blueprint");
        assertThat(catalog.get(0).requiredItems()).singleElement()
                .satisfies(r -> assertThat(r.name()).isEqualTo("Pirate Tag"));
        assertThat(catalog).allSatisfy(o -> assertThat(o.sellPrice()).isNull());
        verify(marketService, never()).getMarketOrders(anyInt(), anyInt());
        verify(eveTypesRepository, times(1)).findAllById(any()); // named once, at load, not per page view
        assertThat(loyaltyService.getCatalog(NO_STORE)).isEmpty();
    }

    @Test
    void unknownStoreHasNoOffers() {
        assertThat(loyaltyService.getOffers(STORE)).isEmpty();
    }

    @Test
    void dailyVolumeAveragesTheLastWeekCountingQuietDaysAsZero() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        List<MarketHistoryEntity> history = List.of(
                MarketHistoryEntity.builder().id(new MarketHistoryId(1, 1, today.minusDays(30))).volume(1_000_000L).build(),
                MarketHistoryEntity.builder().id(new MarketHistoryId(1, 1, today.minusDays(3))).volume(70L).build(),
                MarketHistoryEntity.builder().id(new MarketHistoryId(1, 1, today.minusDays(1))).volume(70L).build());

        assertThat(LoyaltyService.dailyVolume(history)).isEqualTo(20L);
    }
}
