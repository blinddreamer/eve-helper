import Picalculator from "../components/PI/Picalculator";

const title = "EVE Online PI Calculator – Planetary Interaction | EVE Helper";
const description =
  "Plan EVE Online Planetary Interaction production chains from P0 raw materials up to P4 advanced commodities, with factory counts and volumes.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/picalculator" },
  openGraph: { title, description, url: "/picalculator", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function PiCalculator() {
  return <Picalculator />;
}
