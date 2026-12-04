import AppraisalHome from "../components/Appraisal/AppraisalHome";

const title = "EVE Online Appraisal – Price Your Loot & Cargo | EVE Helper";
const description =
  "Paste your EVE Online inventory, cargo or contract and get buy, sell and split values at Jita, Amarr, Rens, Dodixie or Hek, with a shareable link.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/appraisal" },
  openGraph: { title, description, url: "/appraisal", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function Appraisal() {
  return (
    <>
      <h1 className="visually-hidden">EVE Online Appraisal</h1>
      <AppraisalHome />
    </>
  );
}
