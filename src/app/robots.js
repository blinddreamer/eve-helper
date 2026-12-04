// Served at /robots.txt (Cloudflare prepends its content-signal comments).
const base = process.env.NEXT_PUBLIC_BASE_URL || "https://eve-helper.com";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/dashboard" },
    sitemap: `${base}/sitemap.xml`,
  };
}
