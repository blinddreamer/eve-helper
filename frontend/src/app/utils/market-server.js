// Server-side market data for server components (home price board, item pages).
// Every helper returns null/[] on failure: a page must still render if the backend is down.
import { cache } from "react";

const API = process.env.NEXT_PUBLIC_API_URL;
export const JITA_REGION = 10000002;
const JITA_44 = 60003760; // region-wide orders cross (buy > sell); quote the hub station only

async function getJson(url, revalidate) {
  try {
    const res = await fetch(url, revalidate ? { next: { revalidate } } : { cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Best Jita 4-4 sell and buy. revalidate in seconds; omit for a fresh read (backend caches 15 min anyway). */
export const jitaPrices = cache(async (typeId, revalidate) => {
  const orders = await getJson(`${API}market/orders?typeId=${typeId}&regionId=${JITA_REGION}`, revalidate);
  if (!orders) return null;
  let sell = null, buy = null;
  for (const o of orders) {
    if (o.location_id !== JITA_44) continue;
    if (o.is_buy_order) buy = buy == null ? o.price : Math.max(buy, o.price);
    else sell = sell == null ? o.price : Math.min(sell, o.price);
  }
  return { sell, buy };
});

/** The market group an item sits in, plus the other items in it (for breadcrumbs and related links). */
export const marketGroup = cache(async (groupId) => {
  const [groups, types] = await Promise.all([
    getJson(`${API}market/groups`, 86400),
    getJson(`${API}market/groups/${groupId}/types`, 86400),
  ]);
  const group = groups?.find((g) => g.marketGroupId === groupId);
  return group ? { id: groupId, name: group.marketGroupName, types: types || [] } : null;
});

// LP stores. All three come from the backend's memory, so they're read fresh.
/** Every corporation with an LP store, by name; [] for the minute after a backend restart, null if it's unreachable. */
export const lpCorporations = cache(() => getJson(`${API}loyalty/corporations`));
/** A store's offers by name, without prices. */
export const lpCatalog = cache((corporationId) => getJson(`${API}loyalty/corporations/${corporationId}/catalog`));
/** The stores that sell an item, cheapest in LP first. */
export const lpStoresSelling = cache((typeId) => getJson(`${API}loyalty/types/${typeId}/stores`));
