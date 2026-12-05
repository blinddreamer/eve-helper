import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
// Bootstrap first so the site styles override it at equal specificity
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import NavbarMenu from "./components/NavbarMenu";
import Footer from "./components/Footer";
import Video from "./components/Video";
import CookieBanner from "./components/CookieBanner";

// Barlow: plain, industrial, with tabular figures for price columns. The semi-condensed cut sets headings.
const barlow = Barlow({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });
const barlowCondensed = Barlow_Semi_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600"] });

// Status bar / browser chrome color. Dark is the site default; DarkModeToggle keeps it in sync.
export const viewport = {
  themeColor: "#161c23",
};

export const metadata = {
  // Relative canonical/OG URLs in each page resolve against this
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || "https://eve-helper.com"),
  title: "EVE Helper - Industry Calculator/Appraisal for EVE Online",
  description:
    "EVE Helper is an industrial calculator for EVE Online, helping with market appraisals, production costs, and profit calculations.",
  // fallback for pages without pageMeta (404)
  openGraph: { siteName: "EVE Helper", images: ["/social-preview.jpg"] },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <link rel="icon" sizes="192x192" href="/android-chrome-192x192.png" />
        <link rel="icon" sizes="512x512" href="/android-chrome-512x512.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const storedDarkMode = JSON.parse(localStorage.getItem("darkMode"));
                  const isDark = storedDarkMode ?? true;
                  document.documentElement.setAttribute("data-bs-theme", isDark ? "dark" : "light");
                  if (!isDark) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#f3f5f7");
                } catch (e) {}
              })();
            `,
          }}
        />
        {/* Any image that fails (image server down, type without art) gets a placeholder; error does not
            bubble, so this listens in the capture phase. Set early so it also catches failures before hydration. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              document.addEventListener("error", function (e) {
                var img = e.target;
                if (img.tagName !== "IMG" || img.dataset.failed) return;
                img.dataset.failed = "1";
                if (img.dataset.fallback === "hide") img.style.visibility = "hidden";
                else img.src = "/assets/missing.svg";
              }, true);
            `,
          }}
        />

        {/* Statcounter analytics loads from CookieBanner, only after consent */}
      </head>
      <body className={`${barlow.variable} ${barlowCondensed.variable}`}>
        <div id="root">
          <div id="page-frame">
            <Video />
            <CookieBanner />
            <NavbarMenu />
            {children}
            <Footer />
          </div>
        </div>
      </body>
    </html>
  );
}
