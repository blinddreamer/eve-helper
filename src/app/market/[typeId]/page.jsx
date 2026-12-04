import { cache } from "react";
import { notFound } from "next/navigation";
import MarketHome from "../../components/Market/MarketHome";
import MarketCopy from "../../components/Market/MarketCopy";
import JsonLd from "../../components/JsonLd";
import { pageMeta, BASE_URL } from "../../utils/seo";
import { formatIsk } from "../../utils/format";

const JITA_REGION = 10000002;
const JITA_44 = 60003760; // region-wide orders cross (buy > sell); the snippet quotes the hub station

// One indexable page per market item. null = not a market item (404).
const getType = cache(async (typeId) => {
  if (!/^[1-9]\d{0,9}$/.test(typeId)) return null;
  const res = await fetch(`https://esi.evetech.net/latest/universe/types/${typeId}/?datasource=tranquility`, {
    next: { revalidate: 86400 }, // static game data
  });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error(`ESI types/${typeId}: ${res.status}`); // 5xx, not a 404 Google would drop
  const t = await res.json();
  if (!t.published || !t.market_group_id) return null;
  return { type_id: t.type_id, name: t.name, description: t.description, volume: t.volume, packaged_volume: t.packaged_volume, mass: t.mass };
});

// Best Jita 4-4 prices for the snippet; the page still works without them.
const getJitaPrices = cache(async (typeId) => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}market/orders?typeId=${typeId}&regionId=${JITA_REGION}`, {
      cache: "no-store", // backend already caches orders for 15 minutes
    });
    if (!res.ok) return null;
    let sell = null, buy = null;
    for (const o of await res.json()) {
      if (o.location_id !== JITA_44) continue;
      if (o.is_buy_order) buy = buy == null ? o.price : Math.max(buy, o.price);
      else sell = sell == null ? o.price : Math.min(sell, o.price);
    }
    return { sell, buy };
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }) {
  const { typeId } = await params;
  const type = await getType(typeId);
  if (!type) return {};
  const p = await getJitaPrices(typeId);
  const prices = [p?.sell != null && `sell ${formatIsk(p.sell)} ISK`, p?.buy != null && `buy ${formatIsk(p.buy)} ISK`].filter(Boolean);
  return pageMeta({
    path: `/market/${typeId}`,
    title: `${type.name} Price – EVE Online Market | EVE Helper`,
    description: `${type.name} market price in EVE Online${prices.length ? `: Jita ${prices.join(", ")}` : ""}. Live orders and price history in Jita, Amarr, Rens, Dodixie and Hek.`,
  });
}

export default async function MarketItemPage({ params }) {
  const { typeId } = await params;
  const type = await getType(typeId);
  if (!type) notFound();

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Market", item: `${BASE_URL}/market` },
      { "@type": "ListItem", position: 2, name: type.name, item: `${BASE_URL}/market/${typeId}` },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbs} />
      <MarketHome initialItem={{ typeId: type.type_id, name: type.name }} initialTypeInfo={type} />
      <MarketCopy />
    </>
  );
}
