package com.example.pandatribe.feign.contracts;

import com.example.pandatribe.models.industry.SystemCostIndexes;
import com.example.pandatribe.models.market.EsiMarketHistory;
import com.example.pandatribe.models.market.ItemPrice;
import com.example.pandatribe.models.market.MarketPriceData;
import com.example.pandatribe.models.market.MarketType;

import java.util.List;

public interface EveInteractor {
    List<MarketPriceData> getMarketPrices();

    List<SystemCostIndexes> getSystemCostIndexes();

    void sendNotification(String topic, String title, String message, String priority);

    List<MarketType> getMarketTypes();

    List<ItemPrice> getMarketOrders(Integer typeId, Integer regionId);

    List<EsiMarketHistory> getMarketHistory(Integer regionId, Integer typeId);
}
