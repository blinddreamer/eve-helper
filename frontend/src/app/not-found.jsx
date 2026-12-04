import Link from "next/link";

export const metadata = { title: "Page not found | EVE Helper" };

export default function NotFound() {
  return (
    <main className="container not-found">
      <p className="not-found-code">404</p>
      <h1>This page doesn&apos;t exist</h1>
      <p>
        The link may be old, or the item isn&apos;t sold on the market. Try one of the tools instead.
      </p>
      <ul>
        <li><Link href="/market">Market browser</Link></li>
        <li><Link href="/calculator">Industry calculator</Link></li>
        <li><Link href="/appraisal">Appraisal</Link></li>
        <li><Link href="/picalculator">PI calculator</Link></li>
      </ul>
    </main>
  );
}
