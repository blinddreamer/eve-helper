// Served at /sitemap.xml. Submit it in Search Console > Sitemaps.
const base = process.env.NEXT_PUBLIC_BASE_URL || "https://eve-helper.com";

export default function sitemap() {
  return ["", "/appraisal", "/calculator", "/market", "/picalculator", "/cookie-policy"].map(
    (path) => ({ url: `${base}${path}` })
  );
}
