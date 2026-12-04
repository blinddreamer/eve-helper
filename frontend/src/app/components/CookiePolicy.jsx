import Animated from "./Animated";

function CookiePolicy() {
  return (
    <Animated>
      <main className="container prose">
        <h1>Cookie policy</h1>
        <p className="prose-meta">Last updated 4 December 2026</p>

        <h2>What we store</h2>
        <p>
          EVE Helper has no accounts, no ads and no tracking for advertising. It stores a few things in your
          browser:
        </p>
        <ul>
          <li>
            <strong>Your settings</strong>, such as the theme and your last appraisal market, price percentage
            and system. These live in your browser&apos;s local storage, never leave your device and are only used
            to fill in the forms for you.
          </li>
          <li>
            <strong>Your cookie choice</strong>, so we don&apos;t ask again.
          </li>
          <li>
            <strong>Analytics cookies</strong> from{" "}
            <a href="https://statcounter.com/about/legal/" target="_blank" rel="noopener noreferrer">
              Statcounter
            </a>
            , which counts visits and which pages are used. They are set only if you choose &ldquo;Allow
            analytics&rdquo;.
          </li>
          <li>
            <strong>Security cookies</strong> from Cloudflare, which protects the site from abuse. These are needed
            for the site to work and don&apos;t identify you.
          </li>
        </ul>

        <h2>Changing your mind</h2>
        <p>
          To withdraw consent, clear this site&apos;s data in your browser settings. The banner will appear again
          on your next visit and analytics stay off until you allow them. You can also block cookies entirely in
          your browser; the tools keep working without them.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about this policy: <a href="mailto:contact@eve-helper.com">contact@eve-helper.com</a>.
        </p>
      </main>
    </Animated>
  );
}

export default CookiePolicy;
