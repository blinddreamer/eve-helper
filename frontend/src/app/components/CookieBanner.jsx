"use client";
import React, { useState, useEffect } from "react";
import Script from "next/script";
import Link from "next/link";

const CONSENT_KEY = "cookieConsent"; // "true" = accepted, "false" = declined

function readConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

function saveConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // storage blocked: the choice just won't be remembered
  }
}

// Statcounter only runs once the visitor has accepted cookies
function Analytics() {
  return (
    <>
      <Script id="statcounter-config" strategy="afterInteractive">
        {`var sc_project = 13161325; var sc_invisible = 1; var sc_security = "9ec34468";`}
      </Script>
      <Script src="https://www.statcounter.com/counter/counter.js" strategy="afterInteractive" />
    </>
  );
}

export default function CookieBanner() {
  const [consent, setConsent] = useState(undefined); // undefined until read on the client

  useEffect(() => {
    setConsent(readConsent());
  }, []);

  const choose = (value) => {
    saveConsent(value);
    setConsent(value);
  };

  if (consent === "true") return <Analytics />;
  if (consent === undefined || consent === "false") return null;

  return (
    <section className="cookie-banner" aria-label="Cookie consent">
      <p>
        EVE Helper uses Statcounter cookies to count visits. They only load if you allow them.{" "}
        <Link href="/cookie-policy">Cookie policy</Link>
      </p>
      <div className="cookie-banner-actions">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => choose("true")}>
          Allow analytics
        </button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => choose("false")}>
          Decline
        </button>
      </div>
    </section>
  );
}
