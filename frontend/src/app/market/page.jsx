import MarketHome from "../components/Market/MarketHome";
import JsonLd from "../components/JsonLd";
import MarketCopy from "../components/Market/MarketCopy";
import { pageMeta, appJsonLd } from "../utils/seo";

const path = "/market";
const description =
  "Browse EVE Online live market orders and price history for any item across all major trade hubs.";

export const metadata = pageMeta({ path, title: "EVE Online Market Prices & Order Browser | EVE Helper", description });

export default function Market() {
  return (
    <>
      <JsonLd data={appJsonLd({ path, name: "EVE Online Market Browser", description })} />
      <h1 className="visually-hidden">EVE Online Market Browser</h1>
      <MarketHome />
      <MarketCopy />
    </>
  );
}
