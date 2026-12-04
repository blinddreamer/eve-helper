import Homepage from "./components/Homepage";

const title = "EVE Online Industry Calculator & Appraisal Tools | EVE Helper";
const description =
  "Free EVE Online tools: blueprint and reaction profit calculator, loot appraisal, live market prices across trade hubs and a PI calculator.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function Home() {
  return <Homepage />;
}
