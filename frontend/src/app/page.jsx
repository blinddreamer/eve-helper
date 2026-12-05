import Homepage from "./components/Homepage";
import JsonLd from "./components/JsonLd";
import { pageMeta, BASE_URL } from "./utils/seo";
import { jitaPrices } from "./utils/market-server";

// The mineral board quotes live prices: rebuild the page at most every 15 minutes
export const revalidate = 900;

const MINERALS = [
  [34, "Tritanium"], [35, "Pyerite"], [36, "Mexallon"], [37, "Isogen"],
  [38, "Nocxium"], [39, "Zydrine"], [40, "Megacyte"], [11399, "Morphite"],
];

const description =
  "Free EVE Online tools: blueprint and reaction profit calculator, loot appraisal, live market prices across trade hubs, an LP store ISK per LP calculator and a PI calculator.";

export const metadata = pageMeta({
  path: "/",
  title: "EVE Online Industry Calculator & Appraisal Tools | EVE Helper",
  description,
});

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${BASE_URL}/#website`, url: BASE_URL, name: "EVE Helper", description, publisher: { "@id": `${BASE_URL}/#org` } },
    {
      "@type": "Organization",
      "@id": `${BASE_URL}/#org`,
      name: "EVE Helper",
      url: BASE_URL,
      logo: `${BASE_URL}/android-chrome-512x512.png`,
      email: "contact@eve-helper.com",
      sameAs: ["https://github.com/blinddreamer/eve-helper"],
    },
  ],
};

export default async function Home() {
  const minerals = await Promise.all(
    MINERALS.map(async ([typeId, name]) => ({ typeId, name, ...(await jitaPrices(typeId, revalidate)) }))
  );
  return (
    <>
      <JsonLd data={jsonLd} />
      <Homepage minerals={minerals} />
    </>
  );
}
