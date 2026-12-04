// Served at /sitemap.xml. Submit it in Search Console > Sitemaps.
import { BASE_URL } from "./utils/seo";

export const revalidate = 86400; // item list changes rarely; rebuilt at most daily

const PAGES = ["", "/appraisal", "/calculator", "/market", "/picalculator", "/about", "/cookie-policy"];

export default async function sitemap() {
  const pages = PAGES.map((path) => ({ url: `${BASE_URL}${path}` }));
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
