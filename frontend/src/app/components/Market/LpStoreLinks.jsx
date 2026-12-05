"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { publicApi } from "../../utils/axios";
import { formatNumber } from "../../utils/format";
import { corpSlug } from "../../utils/lp.mjs";

const SHOWN = 4;

// "In LP stores" on a market item: each tag opens that store filtered to this item.
// initialStores comes from the server for the page's own item, so the links are in its HTML.
export default function LpStoreLinks({ typeId, name, initialStores }) {
  const [stores, setStores] = useState(initialStores || []);
  const [all, setAll] = useState(false);

  useEffect(() => {
    setAll(false);
    if (initialStores) {
      setStores(initialStores);
      return;
    }
    let current = true;
    setStores([]);
    publicApi.get(`loyalty/types/${typeId}/stores`)
      .then((res) => { if (current) setStores(res.data); })
      .catch(() => {}); // the market page works without it
    return () => { current = false; };
  }, [typeId, initialStores]);

  if (stores.length === 0) return null;
  const shown = all ? stores : stores.slice(0, SHOWN);

  return (
    <div className="lp-store-links">
      <span>In LP stores</span>
      <ul className="popular-items">
        {shown.map((s, i) => (
          <li key={`${s.corporationId}-${i}`}>
            <Link href={`/lpstore/${corpSlug(s.corporationName)}?q=${encodeURIComponent(name)}`} className="popular-item">
              {s.corporationName}
              <span className="lp-tag-cost">
                {formatNumber(s.lpCost)} LP{s.akCost > 0 ? ` + ${formatNumber(s.akCost)} AK` : ""}
                {s.quantity > 1 ? ` for ${formatNumber(s.quantity)}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {stores.length > SHOWN && !all && (
        <button type="button" className="link-button" onClick={() => setAll(true)}>
          +{stores.length - SHOWN} more
        </button>
      )}
    </div>
  );
}
