import Picalculator from "../components/PI/Picalculator";
import JsonLd from "../components/JsonLd";
import ToolCopy from "../components/ToolCopy";
import { pageMeta, appJsonLd } from "../utils/seo";

const path = "/picalculator";
const description =
  "Plan EVE Online Planetary Interaction production chains from P0 raw materials up to P4 advanced commodities, with factory counts and volumes.";

export const metadata = pageMeta({ path, title: "EVE Online PI Calculator – Planetary Interaction | EVE Helper", description });

export default function PiCalculator() {
  return (
    <>
      <JsonLd data={appJsonLd({ path, name: "EVE Online PI Calculator", description })} />
      <header className="container tool-header">
        <h1>EVE Online PI Calculator</h1>
        <p>Plan Planetary Interaction chains from P0 resources up to P4 commodities.</p>
      </header>
      <div className="container">
        <Picalculator />
      </div>
      <ToolCopy
        heading="Planning Planetary Interaction"
        intro={[
          "Choose a commodity and the calculator lays out the whole Planetary Interaction chain behind it: which P0 resources you extract, which P1, P2 and P3 products they turn into, and how many cycles and how much time each step takes with the number of factories you set.",
          "Hover a planet or product in the planet diagram to highlight everything it feeds into and depends on, so you can plan which planets to colonise for a given product.",
        ]}
        faqs={[
          { q: "What do P0 to P4 mean?", a: "The tiers of planetary products: P0 raw resources, P1 processed materials, P2 refined commodities, P3 specialized commodities and P4 advanced commodities." },
        ]}
      />
    </>
  );
}
