import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import LpStore from "../../components/LpStore/LpStore";
import JsonLd from "../../components/JsonLd";
import ToolCopy from "../../components/ToolCopy";
import { pageMeta, appJsonLd, BASE_URL } from "../../utils/seo";
import { lpCorporations, lpCatalog } from "../../utils/market-server";
import { corpSlug, groupCorporations } from "../../utils/lp.mjs";
import { formatNumber } from "../../utils/format";

// /lpstore is the tool and a directory of every store; /lpstore/{corporation} is one store, its offers in the HTML.
const ROOT = "/lpstore";
const description =
  "Rank every EVE Online NPC loyalty point store offer by ISK per LP, using live Jita prices for the item and its required tags and materials.";

async function resolve(params) {
  const { slug = [] } = await params;
  if (slug.length > 1) notFound();
  const corporations = await lpCorporations();
  if (slug.length === 0) return { corporations, corporation: null };
  // a 5xx, not a 404 Google would drop, while the backend is down or still loading the stores
  if (!corporations?.length) throw new Error("LP stores unavailable");
  const corporation = corporations.find((c) => corpSlug(c.name) === slug[0]);
  if (!corporation) notFound();
  return { corporations, corporation };
}

const storePath = (c) => `${ROOT}/${corpSlug(c.name)}`;

export async function generateMetadata({ params }) {
  const { corporation: c } = await resolve(params);
  if (!c) return pageMeta({ path: ROOT, title: "EVE Online LP Store – ISK per LP Calculator | EVE Helper", description });
  return pageMeta({
    path: storePath(c),
    title: `${c.name} LP Store – Best ISK per LP | EVE Helper`,
    description: `All ${formatNumber(c.offerCount)} offers in the ${c.name} loyalty point store${c.factionName ? ` (${c.factionName})` : ""}, ranked by ISK per LP at live Jita prices after the store's ISK and required items.`,
  });
}

/** Store links as chips, for the directory and the related stores. */
function StoreChips({ corporations }) {
  return (
    <ul className="popular-items lp-chips">
      {corporations.map((c) => (
        <li key={c.corporationId}>
          <Link href={storePath(c)} className="popular-item">
            {c.name}
            <span className="lp-tag-cost">{formatNumber(c.offerCount)} offers</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function LpStorePage({ params }) {
  const { corporations, corporation } = await resolve(params);
  const initialOffers = corporation ? await lpCatalog(corporation.corporationId) : null;
  const sameFaction = corporation?.factionId
    ? corporations.filter((c) => c.factionId === corporation.factionId && c.corporationId !== corporation.corporationId)
    : [];

  return (
    <>
      {corporation ? (
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "LP Store", item: `${BASE_URL}${ROOT}` },
            { "@type": "ListItem", position: 2, name: corporation.name, item: `${BASE_URL}${storePath(corporation)}` },
          ],
        }} />
      ) : (
        <JsonLd data={appJsonLd({ path: ROOT, name: "EVE Online LP Store Calculator", description })} />
      )}
      <header className="container tool-header">
        {corporation ? (
          <>
            <h1>{corporation.name} LP Store</h1>
            <p>
              {formatNumber(corporation.offerCount)} offers{corporation.factionName ? ` from this ${corporation.factionName} corporation` : ""},
              ranked by ISK per LP at Jita prices.
            </p>
          </>
        ) : (
          <>
            <h1>EVE Online LP Store</h1>
            <p>Find the best ISK per LP in any NPC corporation&apos;s loyalty store.</p>
          </>
        )}
      </header>
      <div className="container">
        {/* the item search lives in the URL (?q=), read on the client */}
        <Suspense>
          <LpStore corporations={corporations} corporation={corporation} initialOffers={initialOffers} />
        </Suspense>
      </div>

      {corporation && sameFaction.length > 0 && (
        <nav className="container tool-copy" aria-labelledby="lp-related">
          <h2 id="lp-related" className="tool-copy-subhead">More {corporation.factionName} LP stores</h2>
          <StoreChips corporations={sameFaction} />
        </nav>
      )}
      {!corporation && corporations?.length > 0 && (
        <nav className="container tool-copy lp-directory" aria-labelledby="lp-directory">
          <h2 id="lp-directory">Every LP store</h2>
          {groupCorporations(corporations).map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h3 className="tool-copy-subhead">{g.label}</h3>
              <StoreChips corporations={g.corporations} />
            </section>
          ))}
        </nav>
      )}

      <ToolCopy
        heading="Converting loyalty points to ISK"
        intro={[
          "Pick a corporation and every offer in its store is priced at Jita 4-4, or search for an item to compare every store that sells it. ISK per LP is what the item sells for, minus the store's ISK cost and the cost of buying any required items (faction tags, insignia, materials) from Jita sell orders, divided by the LP it costs.",
          "Choose whether you'd list a sell order or sell instantly into buy orders, and set your sales tax and broker fee. Check the traded-per-day column before buying in bulk: a great ISK per LP on an item that barely trades is hard to cash out.",
        ]}
        faqs={[
          { q: "Why do blueprint offers have no ISK per LP?", a: "Blueprint copies from LP stores can't be sold on the market, so their value depends on building the item. Use the industry calculator for those." },
          { q: "How fresh are the prices?", a: "Jita orders are at most 15 minutes old, and traded per day is the average of the last seven days of market history." },
        ]}
      />
    </>
  );
}
