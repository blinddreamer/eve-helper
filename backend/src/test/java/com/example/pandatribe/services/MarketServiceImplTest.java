package com.example.pandatribe.services;

import com.example.pandatribe.feign.contracts.EveInteractor;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryEntity;
import com.example.pandatribe.models.dbmodels.market.MarketHistoryId;
import com.example.pandatribe.models.dbmodels.market.MarketOrderEntity;
import com.example.pandatribe.models.market.EsiMarketHistory;
import com.example.pandatribe.repositories.interfaces.EveMarketGroupsRepository;
import com.example.pandatribe.repositories.interfaces.EveTypesRepository;
import com.example.pandatribe.repositories.interfaces.MarketHistoryRepository;
import com.example.pandatribe.repositories.interfaces.MarketOrderRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MarketServiceImplTest {
    private static final int TYPE = 34;
    private static final int REGION = 10000002;

    @Mock private EveInteractor eveInteractor;
    @Mock private MarketOrderRepository marketOrderRepository;
    @Mock private MarketHistoryRepository marketHistoryRepository;
    @Mock private MarketOrderRefresher marketOrderRefresher;
    @Mock private EveTypesRepository eveTypesRepository;
    @Mock private EveMarketGroupsRepository eveMarketGroupsRepository;
    @InjectMocks private MarketServiceImpl marketService;
    @Captor private ArgumentCaptor<Iterable<MarketHistoryEntity>> saved;

    private static MarketHistoryEntity day(LocalDate date) {
        return MarketHistoryEntity.builder().id(new MarketHistoryId(TYPE, REGION, date)).build();
    }

    private static EsiMarketHistory esiDay(LocalDate date) {
        EsiMarketHistory h = new EsiMarketHistory();
        h.setDate(date);
        return h;
    }

    @Test
    @DisplayName("History that reaches yesterday is served from the DB without calling ESI")
    void freshHistoryDoesNotCallEsi() {
        List<MarketHistoryEntity> db = List.of(day(LocalDate.now().minusDays(1)));
        when(marketHistoryRepository.findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(TYPE, REGION)).thenReturn(db);

        assertThat(marketService.getMarketHistory(TYPE, REGION)).isSameAs(db);
        verify(eveInteractor, never()).getMarketHistory(anyInt(), anyInt());
    }

    @Test
    @DisplayName("Stale history only saves the ESI days after the newest stored day")
    void staleHistoryAppendsOnlyNewDays() {
        LocalDate latest = LocalDate.now().minusDays(5);
        List<MarketHistoryEntity> stale = List.of(day(latest.minusDays(1)), day(latest));
        List<MarketHistoryEntity> updated = new ArrayList<>(stale);
        updated.add(day(LocalDate.now().minusDays(1)));
        // read before the lock, again inside it, then once after saving
        when(marketHistoryRepository.findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(TYPE, REGION))
                .thenReturn(stale, stale, updated);
        when(eveInteractor.getMarketHistory(REGION, TYPE)).thenReturn(List.of(
                esiDay(latest.minusDays(1)), esiDay(latest), esiDay(latest.plusDays(1)), esiDay(LocalDate.now().minusDays(1))));

        assertThat(marketService.getMarketHistory(TYPE, REGION)).isSameAs(updated);

        verify(marketHistoryRepository).saveAll(saved.capture());
        List<LocalDate> savedDates = new ArrayList<>();
        saved.getValue().forEach(e -> savedDates.add(e.getId().getDate()));
        assertThat(savedDates).containsExactly(latest.plusDays(1), LocalDate.now().minusDays(1));
    }

    @Test
    @DisplayName("A thread that waited for the lock reuses history another thread just stored")
    void waiterReusesHistoryStoredMeanwhile() {
        List<MarketHistoryEntity> filled = List.of(day(LocalDate.now().minusDays(1)));
        when(marketHistoryRepository.findByIdTypeIdAndIdRegionIdOrderByIdDateAsc(TYPE, REGION))
                .thenReturn(List.of(), filled);

        assertThat(marketService.getMarketHistory(TYPE, REGION)).isSameAs(filled);
        verify(eveInteractor, never()).getMarketHistory(anyInt(), anyInt());
        verify(marketHistoryRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Orders fetched within the cache window come from the DB")
    void freshOrdersDoNotCallEsi() {
        MarketOrderEntity order = MarketOrderEntity.builder().fetchedAt(LocalDateTime.now().minusMinutes(2)).build();
        when(marketOrderRepository.findTopByTypeIdAndRegionIdOrderByFetchedAtDesc(TYPE, REGION)).thenReturn(Optional.of(order));
        when(marketOrderRepository.findByTypeIdAndRegionId(TYPE, REGION)).thenReturn(List.of(order));

        assertThat(marketService.getMarketOrders(TYPE, REGION)).containsExactly(order);
        verify(eveInteractor, never()).getMarketOrders(anyInt(), anyInt());
    }
}
