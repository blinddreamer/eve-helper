import Link from "next/link";
import ToolCopy from "../ToolCopy";

// A few commonly traded items, so the item pages get links from inside the site too.
const POPULAR = [
  [34, "Tritanium"], [35, "Pyerite"], [36, "Mexallon"], [37, "Isogen"], [38, "Nocxium"],
  [39, "Zydrine"], [40, "Megacyte"], [11399, "Morphite"], [40520, "Large Skill Injector"], [40519, "Skill Extractor"],
];

// Shared by /market and /market/[typeId]
export default function MarketCopy() {
  return (
    <>
      <ToolCopy
        heading="About the market browser"
        intro={[
          "Find any item through search or the in-game market group tree and compare buy and sell orders side by side in Jita, Amarr, Rens, Dodixie and Hek. Open a hub to see its full order book and daily price history.",
        ]}
        faqs={[
          { q: "How fresh are the orders?", a: "Orders are refreshed from CCP's public EVE API at most 15 minutes after the last request for that item." },
          { q: "How much price history is there?", a: "About 13 months of daily history per item and region, growing every day." },
        ]}
      />
      <nav className="container tool-copy" aria-labelledby="popular-items">
        <h2 id="popular-items" className="tool-copy-subhead">Prices of popular items</h2>
        <ul className="popular-items">
          {POPULAR.map(([id, name]) => (
            <li key={id}>
              <Link href={`/market/${id}`} className="popular-item">
                <img src={`https://images.evetech.net/types/${id}/icon?size=32`} alt="" width={24} height={24} loading="lazy" />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
