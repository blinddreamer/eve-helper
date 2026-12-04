import CalculatorHome from "../components/Calculator/CalculatorHome";

const title = "EVE Online Industry & Blueprint Calculator | EVE Helper";
const description =
  "Calculate materials, job install costs and profit for any EVE Online blueprint or reaction, including every sub-component in the build chain.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/calculator" },
  openGraph: { title, description, url: "/calculator", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function Calculator() {
  return (
    <>
      <h1 className="visually-hidden">EVE Online Industry Calculator</h1>
      <CalculatorHome />
    </>
  );
}
