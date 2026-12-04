import AppraisalHome from "../components/Appraisal/AppraisalHome";
import JsonLd from "../components/JsonLd";
import ToolCopy from "../components/ToolCopy";
import { pageMeta, appJsonLd } from "../utils/seo";

const path = "/appraisal";
const description =
  "Paste your EVE Online inventory, cargo or contract and get buy, sell and split values at Jita, Amarr, Rens, Dodixie or Hek, with a shareable link.";

export const metadata = pageMeta({ path, title: "EVE Online Appraisal – Price Your Loot & Cargo | EVE Helper", description });

export default function Appraisal() {
  return (
    <>
      <JsonLd data={appJsonLd({ path, name: "EVE Online Appraisal", description })} />
      <header className="container tool-header">
        <h1>EVE Online Appraisal</h1>
        <p>Paste items from the game to price them at any trade hub.</p>
      </header>
      <AppraisalHome />
      <ToolCopy
        heading="How the appraisal works"
        intro={[
          "Copy items from your inventory, cargo hold or a contract in the EVE client and paste them in. The appraisal prices every line at the trade hub you choose and totals buy, sell and split values.",
          "Each appraisal gets its own link, so you can share a price with a buyer, a corp mate or a buyback program. You can also see what the items reprocess into and how they compress.",
        ]}
        faqs={[
          {
            q: "What is the split price?",
            a: "The midpoint between the highest buy order and the lowest sell order for each item.",
          },
          {
            q: "What does the percentage do?",
            a: "It scales the totals, for example to quote 90% of Jita buy for a buyback.",
          },
          {
            q: "Which markets are supported?",
            a: "Jita, Amarr, Rens, Dodixie and Hek, the five main trade hubs.",
          },
        ]}
      />
    </>
  );
}
