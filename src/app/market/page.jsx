import MarketHome from "../components/Market/MarketHome";

const title = "EVE Online Market Prices & Order Browser | EVE Helper";
const description =
  "Browse EVE Online live market orders and price history for any item across all major trade hubs.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/market" },
  openGraph: { title, description, url: "/market", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function Market() {
  return (
    <>
      <h1 className="visually-hidden">EVE Online Market Browser</h1>
      <MarketHome />
    </>
  );
}
