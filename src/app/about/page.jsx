import Link from "next/link";
import { pageMeta } from "../utils/seo";

export const metadata = pageMeta({
  path: "/about",
  title: "About EVE Helper – Free EVE Online Industry & Market Tools",
  description:
    "What EVE Helper is, where its EVE Online market and industry data comes from, and how to get in touch.",
});

export default function About() {
  return (
    <main className="container about-page">
      <h1 className="tool-title">About EVE Helper</h1>
      <p>
        EVE Helper is a free, independent, open-source set of tools for EVE Online industry and trading:
        an <Link href="/calculator">industry calculator</Link>, an <Link href="/appraisal">appraisal tool</Link>,
        a <Link href="/market">market browser</Link> and a <Link href="/picalculator">PI calculator</Link>.
      </p>

      <h2>Where the data comes from</h2>
      <p>
        Market orders, price history, industry cost indexes and item data come from CCP&apos;s public EVE API (ESI).
        Orders are refreshed at most 15 minutes after the last request for an item, and price history goes back
        about 13 months. Blueprint and item details come from CCP&apos;s static game data.
      </p>

      <h2>Open source</h2>
      <p>
        The code is public on <a href="https://github.com/blinddreamer/eve-helper-frontend">GitHub</a> and the
        site runs from the published <a href="https://hub.docker.com/r/blinddreamer/eve-helper-frontend">Docker image</a>.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, bugs or ideas: <a href="mailto:contact@eve-helper.com">contact@eve-helper.com</a>.
      </p>

      <p>
        EVE Helper is a fan project and is not affiliated with or endorsed by CCP hf.
      </p>
    </main>
  );
}
