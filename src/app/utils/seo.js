// Shared page metadata + JSON-LD so every page emits the same set of tags.
export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://eve-helper.com";

export function pageMeta({ path, title, description, robots }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website" },
    twitter: { title, description, card: "summary_large_image" },
    ...(robots && { robots }),
  };
}

export function appJsonLd({ path, name, description }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url: `${BASE_URL}${path}`,
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    about: { "@type": "VideoGame", name: "EVE Online" },
  };
}
