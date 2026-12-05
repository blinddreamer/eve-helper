package com.example.pandatribe.feign.contracts;

import com.example.pandatribe.models.industry.SystemCostIndexes;
import com.example.pandatribe.models.loyalty.EsiFaction;
import com.example.pandatribe.models.loyalty.LpOffer;
import com.example.pandatribe.models.market.MarketPriceData;
import com.example.pandatribe.models.market.EsiMarketHistory;
import com.example.pandatribe.models.universe.UniverseNameEntry;
import feign.Headers;
import feign.Param;
import feign.RequestLine;
import feign.Response;

import java.util.List;


@Headers({"Accept: application/json",
"Content-type: application/json"})
public interface EveApiList {

    @RequestLine("GET /latest/markets/prices")
    List<MarketPriceData> getMarketPrices();

    @RequestLine("GET /latest/industry/systems")
    List<SystemCostIndexes> getSystemCostIndexes();

    @RequestLine("GET /latest/markets/{regionId}/types/?datasource=tranquility&page={page}")
    Response getMarketTypeIds(@Param("regionId") Integer regionId, @Param("page") Integer page);

    @RequestLine("POST /latest/universe/names/?datasource=tranquility")
    List<UniverseNameEntry> resolveUniverseNames(List<Integer> ids);

    @RequestLine("GET /latest/markets/{regionId}/orders/?datasource=tranquility&order_type=all&type_id={typeId}&page={page}")
    Response getMarketOrdersPage(@Param("regionId") Integer regionId, @Param("typeId") Integer typeId, @Param("page") Integer page);

    @RequestLine("GET /latest/markets/{regionId}/history/?datasource=tranquility&type_id={typeId}")
    List<EsiMarketHistory> getMarketHistory(@Param("regionId") Integer regionId, @Param("typeId") Integer typeId);

    @RequestLine("GET /latest/corporations/npccorps/?datasource=tranquility")
    List<Integer> getNpcCorporationIds();

    @RequestLine("GET /latest/loyalty/stores/{corporationId}/offers/?datasource=tranquility")
    List<LpOffer> getLoyaltyOffers(@Param("corporationId") Integer corporationId);

    @RequestLine("GET /latest/universe/factions/?datasource=tranquility")
    List<EsiFaction> getFactions();
}
