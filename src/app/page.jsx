import Homepage from "./components/Homepage";
import JsonLd from "./components/JsonLd";
import { pageMeta, BASE_URL } from "./utils/seo";

const description =
  "Free EVE Online tools: blueprint and reaction profit calculator, loot appraisal, live market prices across trade hubs and a PI calculator.";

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
      sameAs: ["https://github.com/blinddreamer/eve-helper-frontend"],
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <Homepage />
    </>
  );
}
