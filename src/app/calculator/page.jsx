import CalculatorHome from "../components/Calculator/CalculatorHome";
import JsonLd from "../components/JsonLd";
import ToolCopy from "../components/ToolCopy";
import { pageMeta, appJsonLd } from "../utils/seo";

const path = "/calculator";
const description =
  "Calculate materials, job install costs and profit for any EVE Online blueprint or reaction, including every sub-component in the build chain.";

export const metadata = pageMeta({ path, title: "EVE Online Industry & Blueprint Calculator | EVE Helper", description });

export default function Calculator() {
  return (
    <>
      <JsonLd data={appJsonLd({ path, name: "EVE Online Industry Calculator", description })} />
      <header className="container tool-header">
        <h1>EVE Online Industry Calculator</h1>
        <p>Materials, job costs and profit for any blueprint or reaction.</p>
      </header>
      <CalculatorHome />
      <ToolCopy
        heading="What the industry calculator does"
        intro={[
          "Pick any blueprint or reaction, set your runs, material efficiency, structure, rigs, system and facility tax, and the calculator works out the full bill of materials, the job installation cost and the profit against current market prices.",
          "Every component that can itself be built is broken down into its own materials, so you can decide part by part whether to build it or buy it, all the way down the chain.",
        ]}
        faqs={[
          {
            q: "How is the job installation cost calculated?",
            a: "It uses the industry cost index of the system you choose, the estimated item value and your facility tax, the same inputs the game uses for the job fee.",
          },
          {
            q: "Where do the prices come from?",
            a: "From live market orders in the trade hub region you select, pulled from CCP's public EVE API.",
          },
          {
            q: "What does advanced mode add?",
            a: "Separate settings for components and reactions, so sub-builds can use a different structure, rigs or system than the final product.",
          },
        ]}
      />
    </>
  );
}
