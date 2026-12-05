import Link from "next/link";
import HomeSearch from "./HomeSearch";
import { formatIsk } from "../utils/format";
import { IMAGES, typeIconUrl } from "../utils/eve";

const RORQUAL = 28352;

const TOOLS = [
  {
    href: "/calculator",
    title: "Industry calculator",
    text: "Materials, job costs and profit for any blueprint or reaction, down through every sub-component.",
    icon: typeIconUrl(RORQUAL + 1, "Rorqual Blueprint", 64),
  },
  {
    href: "/appraisal",
    title: "Appraisal",
    text: "Paste your inventory and get buy, sell and split values at any trade hub, with a link to share.",
    icon: typeIconUrl(11489, "Giant Secure Container", 64),
  },
  {
    href: "/market",
    title: "Market browser",
    text: "Live orders and price history for every item across Jita, Amarr, Rens, Dodixie and Hek.",
    icon: typeIconUrl(44992, "PLEX", 64),
  },
  {
    href: "/lpstore",
    title: "LP store",
    text: "Every NPC loyalty store ranked by ISK per LP, after the store's ISK and the tags or items it asks for.",
    icon: typeIconUrl(15632, "Republic Fleet Commander Insignia I", 64),
  },
  {
    href: "/picalculator",
    title: "PI calculator",
    text: "Planetary Interaction production chains, from raw materials up to advanced commodities.",
    icon: "/assets/temperate.png",
  },
];

const QUICK = [
  [34, "Tritanium"],
  [40520, "Large Skill Injector"],
  [40519, "Skill Extractor"],
  [28668, "Nanite Repair Paste"],
];

// minerals: [{ typeId, name, sell, buy }], prices may be null
function MineralBoard({ minerals }) {
  return (
    <section className="price-board" aria-labelledby="price-board-title">
      <h2 id="price-board-title">Mineral prices in Jita 4-4</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Mineral</th>
            <th scope="col" className="num">Sell</th>
            <th scope="col" className="num">Buy</th>
          </tr>
        </thead>
        <tbody>
          {minerals.map((m) => (
            <tr key={m.typeId}>
              <th scope="row">
                <Link href={`/market/${m.typeId}`}>
                  <img src={typeIconUrl(m.typeId, m.name)} alt="" width={20} height={20} />
                  {m.name}
                </Link>
              </th>
              <td className="num price-sell">{formatIsk(m.sell)}</td>
              <td className="num price-buy">{formatIsk(m.buy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="price-board-note">Best station orders in ISK, refreshed every 15 minutes.</p>
    </section>
  );
}

function Homepage({ minerals }) {
  const hasPrices = minerals.some((m) => m.sell != null || m.buy != null);
  return (
    <main className="home">
      <section className="home-hero">
        {/* CCP's own render of the Rorqual, the industry capital ship: the edges fade into the panel */}
        <div className="home-hero-backdrop" aria-hidden="true">
          <img
            className="home-hero-art"
            src={`${IMAGES}/types/${RORQUAL}/render?size=1024`}
            alt=""
            width={1024}
            height={1024}
            fetchPriority="high"
            data-fallback="hide"
          />
        </div>
        <div className="home-hero-content">
          <h1>Industry and market tools for EVE Online</h1>
          <p className="home-hero-lead">
            Work out what a build really costs, what your loot is worth, where to sell it, and what your{" "}
            <Link href="/lpstore">loyalty points</Link> are worth in ISK.
          </p>
          <div className="home-hero-search">
            <HomeSearch />
          </div>
          <p className="home-hero-quick">
            <span>Popular:</span>
            {QUICK.map(([id, name]) => (
              <Link key={id} href={`/market/${id}`}>{name}</Link>
            ))}
          </p>
        </div>
        <Link href={`/market/${RORQUAL}`} className="home-hero-credit">Rorqual, the industrial capital ship</Link>
      </section>

      <div className="home-grid">
        <nav aria-label="Tools">
          <ul className="home-tools">
            {TOOLS.map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href} className="home-tool">
                  <img src={tool.icon} alt="" width={44} height={44} className="home-tool-icon" />
                  <span className="home-tool-title">{tool.title}</span>
                  <span className="home-tool-text">{tool.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {hasPrices && <MineralBoard minerals={minerals} />}
      </div>
    </main>
  );
}

export default Homepage;
