// EVE-specific constants and helpers shared by the market, appraisal and SEO code.

export const IMAGES = "https://images.evetech.net";

// The five trade hubs. Prices are quoted at each hub's main station, as traders do: region-wide orders
// from outlying stations make best buy exceed best sell. History is per region (that's all ESI has).
export const REGIONS = [
  { id: 10000002, station: 60003760, name: "Jita",    full: "Jita 4-4",     region: "The Forge"   },
  { id: 10000043, station: 60008494, name: "Amarr",   full: "Amarr 8",      region: "Domain"      },
  { id: 10000030, station: 60004588, name: "Rens",    full: "Rens 6-8",     region: "Heimatar"    },
  { id: 10000032, station: 60011866, name: "Dodixie", full: "Dodixie 9-20", region: "Sinq Laison" },
  { id: 10000042, station: 60005686, name: "Hek",     full: "Hek 8-12",     region: "Metropolis"  },
];

/** market is keyed the way the backend stores it: "regionId_stationId". */
export function hubName(market) {
  return REGIONS.find((r) => `${r.id}_${r.station}` === market)?.name || "Unknown market";
}

/** Blueprints use a different image endpoint than items. SKINs have no image on the server at all. */
export function typeIconUrl(typeId, name, size = 32) {
  if (name?.endsWith(" SKIN")) return "/assets/skin.svg";
  const kind = name?.endsWith(" Blueprint Copy") ? "bpc" : name?.endsWith(" Blueprint") ? "bp" : "icon";
  return `${IMAGES}/types/${typeId}/${kind}?size=${size}`;
}
