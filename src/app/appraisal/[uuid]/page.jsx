import { cache } from "react";
import { notFound } from "next/navigation";
import AppraisalHome from "@/app/components/Appraisal/AppraisalHome";
import { publicApi } from "../../utils/axios";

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

// generateMetadata function updates the metadata dynamically for SEO purposes.
export async function generateMetadata({ params }) {
  // Await params to correctly get the uuid.
  const { uuid } = await params;
  function getMarketName(marketId) {
    const marketMap = {
        "10000002_60003760": "Jita",
        "10000043_60008494": "Amarr", // Fixed spelling
        "10000030_60004588": "Rens",
        "10000032_60011866": "Dodixie",
        "10000042_60005686": "Hek"
    };

    return marketMap[marketId] || "Unknown Market";
}

function formatPrice(price) {
  if (price >= 1e9) {
    return (price / 1e9).toFixed(1) + "B"; // Convert to billion and add "B"
  } else if (price >= 1e6) {
    return (price / 1e6).toFixed(1) + "M"; // Convert to million and add "M"
  } else if (price >= 1e3) {
    return (price / 1e3).toFixed(1) + "K"; // Convert to thousand and add "K"
  } else {
    return price.toFixed(0); // Otherwise, return as it is
  }
}

  // Set the default metadata with a placeholder.
  // Shared appraisals are thin user-generated pages: keep them out of the index, still follow links.
  const robots = { index: false, follow: true };
  let metadata = {
    title: "Appraisal - EVE Helper", // Default title.
    description: "Check out this appraisal!", // Default description.
    robots,
    // openGraph: {
    //   title: "Appraisal - EVE Helper", // Default OG title.
    //   description: "Check out this appraisal!", // Default OG description.
    //   url: `${process.env.NEXT_PUBLIC_BASE_URL}/appraisal/${uuid}`,
    //   type: "website",
    // },
    // twitter: {
    //   title: "Appraisal - EVE Helper",
    //   description: "Check out this appraisal!",
    //   card: "summary_large_image",
    //   }
  };

  const appraisal = await getAppraisal(uuid);
  if (appraisal) {
      // Update metadata with fetched data.
      const title = `${appraisal.pricePercentage}% ${getMarketName(appraisal.market) || "Unknown Market"} ${appraisal.transactionType}: ${appraisal.transactionType === "SPLIT"
            ? formatPrice(appraisal.appraisalResult?.estimateTotalSplit)
            : appraisal.transactionType === "SELL"
            ? formatPrice(appraisal.appraisalResult?.estimateTotalSell)
            : formatPrice(appraisal.appraisalResult?.estimateTotalBuy)} ISK${appraisal.system ? ` @ ${appraisal.system}` : ""}`;
      const description = appraisal.appraisalResult?.appraisals
      ?.map(res => `${res.item}: ${appraisal.transactionType === "SPLIT" ? formatPrice(res.splitPrice) : appraisal.transactionType === "BUY" ? formatPrice(res.buyOrderPrice) : formatPrice(res.sellOrderPrice)}`)
      ?.join(", ") ||  "No items available"; // Avoids potential undefined issues
    
    metadata = {
      title: title, // Dynamic title
      robots,
      alternates: { canonical: `/appraisal/${uuid}` },
      description: description, // Dynamic description
      openGraph: {
        title: title, // Updated OG title
        description: description, // No need for `{description}`, just use the variable
        url: `/appraisal/${uuid}`,
        type: "website",
      },
      twitter: {
        title: title,
        description: description,
        card: "summary_large_image",
        }
    };
  }

  return metadata;
}

export default async function AppraisalPage({ params }) {
  const { uuid } = await params;
  // Real 404 status instead of a 200 "empty" page (Search Console soft 404)
  if ((await getAppraisal(uuid)) === null) notFound();
  return <AppraisalHome />;
}
