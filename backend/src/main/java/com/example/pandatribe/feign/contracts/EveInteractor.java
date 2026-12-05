package com.example.pandatribe.feign.contracts;

import com.example.pandatribe.models.industry.SystemCostIndexes;
import com.example.pandatribe.models.loyalty.EsiFaction;
import com.example.pandatribe.models.loyalty.LpOffer;
import com.example.pandatribe.models.market.EsiMarketHistory;
import com.example.pandatribe.models.market.ItemPrice;
import com.example.pandatribe.models.market.MarketPriceData;
import com.example.pandatribe.models.market.MarketType;
import com.example.pandatribe.models.universe.UniverseNameEntry;

import java.util.List;

public interface EveInteractor {
    List<MarketPriceData> getMarketPrices();

    List<SystemCostIndexes> getSystemCostIndexes();

    void sendNotification(String topic, String title, String message, String priority);

    List<MarketType> getMarketTypes();

    List<ItemPrice> getMarketOrders(Integer typeId, Integer regionId);

    List<EsiMarketHistory> getMarketHistory(Integer regionId, Integer typeId);

    List<Integer> getNpcCorporationIds();

    List<LpOffer> getLoyaltyOffers(Integer corporationId);

    List<EsiFaction> getFactions();

    /** ESI takes at most 1000 ids per call. */
    List<UniverseNameEntry> resolveNames(List<Integer> ids);
}
