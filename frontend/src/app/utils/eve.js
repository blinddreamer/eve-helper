// EVE-specific constants and helpers shared by the market, appraisal and SEO code.

export const IMAGES = "https://images.evetech.net";

/** Trade hub stations, keyed the way the backend stores a market: "regionId_stationId". */
export const HUBS = {
  "10000002_60003760": "Jita",
  "10000043_60008494": "Amarr",
  "10000030_60004588": "Rens",
  "10000032_60011866": "Dodixie",
  "10000042_60005686": "Hek",
};

export function hubName(market) {
  return HUBS[market] || "Unknown market";
}

/** Blueprints use a different image endpoint than items. */
export function typeIconUrl(typeId, name, size = 32) {
  const kind = name?.endsWith(" Blueprint Copy") ? "bpc" : name?.endsWith(" Blueprint") ? "bp" : "icon";
  return `${IMAGES}/types/${typeId}/${kind}?size=${size}`;
}
