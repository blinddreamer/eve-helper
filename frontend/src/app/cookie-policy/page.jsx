import CookiePolicy from "../components/CookiePolicy";
import { pageMeta } from "../utils/seo";

export const metadata = pageMeta({
  path: "/cookie-policy",
  title: "Cookie Policy | EVE Helper",
  description: "Which cookies EVE Helper uses, why, and how to control them.",
});

export default function CookiePolicyPage() {
  return <CookiePolicy />;
}
