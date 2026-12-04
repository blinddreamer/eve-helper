import { cache } from "react";
import { notFound } from "next/navigation";
import AppraisalHome from "@/app/components/Appraisal/AppraisalHome";
import { publicApi } from "../../utils/axios";
import { pageMeta } from "../../utils/seo";
import { hubName } from "../../utils/eve";
import { formatCompact } from "../../utils/format";

// Shared by generateMetadata and the page so the backend is hit once per request.
// null = backend says it doesn't exist; undefined = backend unreachable (still render).
const getAppraisal = cache(async (uuid) => {
  try {
    return (await publicApi.get(`appraisal/${uuid}`)).data;
  } catch (error) {
    if (error.response?.status === 404) return null;
    console.error("Failed to fetch appraisal:", error.message);
    return undefined;
  }
});

const TOTAL = { SPLIT: "estimateTotalSplit", SELL: "estimateTotalSell", BUY: "estimateTotalBuy" };
const UNIT = { SPLIT: "splitPrice", SELL: "sellOrderPrice", BUY: "buyOrderPrice" };

// Shared appraisals are thin user-generated pages: keep them out of the index, still follow links.
const robots = { index: false, follow: true };

export async function generateMetadata({ params }) {
  const { uuid } = await params;
  const appraisal = await getAppraisal(uuid);
  if (!appraisal) return { title: "Appraisal | EVE Helper", robots };

  const type = appraisal.transactionType;
  const result = appraisal.appraisalResult || {};
  // the backend stores full-price values; the page (AppraisalResult) applies the percentage, so do the same here
  const pct = (appraisal.pricePercentage || 100) / 100;
  const title = `${appraisal.pricePercentage}% ${hubName(appraisal.market)} ${type}: ${formatCompact((result[TOTAL[type] || TOTAL.BUY] || 0) * pct)} ISK${appraisal.system ? ` @ ${appraisal.system}` : ""}`;
  const description =
    (result.appraisals || [])
      .filter(Boolean)
      .map((a) => `${a.item}: ${formatCompact((a[UNIT[type] || UNIT.BUY] || 0) * pct)}`)
      .join(", ") || "No items available";
  return pageMeta({ path: `/appraisal/${uuid}`, title, description, robots });
}

export default async function AppraisalPage({ params }) {
  const { uuid } = await params;
  // Real 404 status instead of a 200 "empty" page (Search Console soft 404)
  const appraisal = await getAppraisal(uuid);
  if (appraisal === null) notFound();
  return (
    <>
      <header className="container tool-header">
        <h1>Shared appraisal</h1>
      </header>
      {/* undefined when the backend was unreachable: the client then fetches it itself */}
      <AppraisalHome initialAppraisal={appraisal} />
    </>
  );
}
