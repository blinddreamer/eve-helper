package com.example.pandatribe.models.loyalty;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/** ESI /universe/factions/ entry; only what the LP store groups by. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record EsiFaction(@JsonProperty("faction_id") Integer factionId, @JsonProperty("name") String name) {
}
