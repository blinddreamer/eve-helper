// Served at /sitemap.xml. Submit it in Search Console > Sitemaps.
import { BASE_URL } from "./utils/seo";
import { corpSlug } from "./utils/lp.mjs";

export const revalidate = 86400; // item list changes rarely; rebuilt at most daily

const PAGES = ["", "/appraisal", "/calculator", "/market", "/picalculator", "/lpstore", "/about", "/cookie-policy"];

/** One page per NPC corporation with an LP store. */
async function lpStorePages() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}loyalty/corporations`, { next: { revalidate } });
    if (!res.ok) return [];
    return (await res.json()).map((c) => ({ url: `${BASE_URL}/lpstore/${corpSlug(c.name)}` }));
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const pages = PAGES.map((path) => ({ url: `${BASE_URL}${path}` })).concat(await lpStorePages());
  try {
    // ~19k items, under the 50k-per-sitemap limit
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}market/types`, { next: { revalidate } });
    if (!res.ok) return pages;
    const types = await res.json();
    return pages.concat(types.map((t) => ({ url: `${BASE_URL}/market/${t.typeId}` })));
  } catch {
    return pages; // backend down at build time: static pages now, items on the next revalidation
  }
}
