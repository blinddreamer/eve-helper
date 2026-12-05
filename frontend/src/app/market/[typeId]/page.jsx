import { cache } from "react";
import { notFound } from "next/navigation";
import MarketHome from "../../components/Market/MarketHome";
import MarketCopy from "../../components/Market/MarketCopy";
import JsonLd from "../../components/JsonLd";
import { pageMeta, BASE_URL } from "../../utils/seo";
import { formatIsk } from "../../utils/format";
import { jitaPrices, marketGroup, lpStoresSelling } from "../../utils/market-server";
import Link from "next/link";
import { typeIconUrl } from "../../utils/eve";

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
  return { type_id: t.type_id, name: t.name, description: t.description, volume: t.volume, packaged_volume: t.packaged_volume, mass: t.mass, market_group_id: t.market_group_id };
});

export async function generateMetadata({ params }) {
  const { typeId } = await params;
  const type = await getType(typeId);
  if (!type) return {};
  const p = await jitaPrices(typeId);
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

  const [group, lpStores] = await Promise.all([marketGroup(type.market_group_id), lpStoresSelling(typeId)]);
  const related = (group?.types || []).filter((t) => t.typeId !== type.type_id).slice(0, 24);

  // Market groups have no page of their own, so the trail stays two levels (every crumb needs a URL)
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
      {/* lpStores null (backend down): the chips load on the client instead */}
      <MarketHome initialItem={{ typeId: type.type_id, name: type.name }} initialTypeInfo={type} initialLpStores={lpStores ?? undefined} />
      {related.length > 0 && (
        <nav className="container tool-copy" aria-labelledby="related-items">
          <h2 id="related-items" className="tool-copy-subhead">More in {group.name}</h2>
          <ul className="popular-items">
            {related.map((t) => (
              <li key={t.typeId}>
                <Link href={`/market/${t.typeId}`} className="popular-item">
                  <img src={typeIconUrl(t.typeId, t.name)} alt="" width={24} height={24} loading="lazy" />
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <MarketCopy />
    </>
  );
}
