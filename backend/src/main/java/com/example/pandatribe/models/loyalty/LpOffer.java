package com.example.pandatribe.models.loyalty;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/** One offer as ESI's /loyalty/stores/{corporation_id}/offers/ returns it. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record LpOffer(
        @JsonProperty("offer_id") Integer offerId,
        @JsonProperty("type_id") Integer typeId,
        @JsonProperty("quantity") Integer quantity,
        @JsonProperty("lp_cost") Long lpCost,
        @JsonProperty("isk_cost") Long iskCost,
        // Analysis Kredits, a second currency a few Sisters of EVE offers also cost
        @JsonProperty("ak_cost") Long akCost,
        @JsonProperty("required_items") List<RequiredItem> requiredItems) {

    public LpOffer {
        akCost = akCost == null ? 0L : akCost;
        requiredItems = requiredItems == null ? List.of() : requiredItems;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RequiredItem(
            @JsonProperty("type_id") Integer typeId,
            @JsonProperty("quantity") Integer quantity) {
    }
}
