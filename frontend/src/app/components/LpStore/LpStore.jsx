"use client";
import { Fragment, memo, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Table from "react-bootstrap/Table";
import Form from "react-bootstrap/Form";
import { PiCaretRightBold, PiWarningBold } from "react-icons/pi";
import { publicApi } from "../../utils/axios";
import { formatCompact, formatIsk, formatNumber } from "../../utils/format";
import { typeIconUrl } from "../../utils/eve";
import { valueOffer, marketWarning, groupCorporations, sortRows, corpSlug } from "../../utils/lp.mjs";

const COLUMNS = [
  { key: "lpCost", label: "LP" },
  { key: "iskCost", label: "ISK" },
  { key: null, label: "Materials" },
  { key: "revenue", label: "Sells for" },
  { key: "profit", label: "Profit" },
  { key: "iskPerLp", label: "ISK / LP" },
  { key: "dailyVolume", label: "Traded / day" },
];
const SEARCH_MIN_LENGTH = 3; // as the backend
// Accounting V and Broker Relations V, no standings, NPC station: a sell order pays 3.37% sales tax
// plus a 1.5% broker fee; selling into a buy order pays only the sales tax.
const DEFAULT_TAX = { sell: 4.87, buy: 3.37 };
const ICON_STACK = 4;
const SOLD_BY_SHOWN = 8;

function Icon({ typeId, name, size = 24 }) {
  return <img src={typeIconUrl(typeId, name)} alt="" width={size} height={size} loading="lazy" />;
}

/** useState kept in localStorage, so the sell settings carry over between stores (each its own page) and visits. */
function useSetting(key, initial) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`lpstore.${key}`);
      if (saved != null) setValue(JSON.parse(saved));
    } catch { /* storage blocked or garbled: keep the default */ }
  }, [key]);
  const save = useCallback((next) => {
    setValue(next);
    try { localStorage.setItem(`lpstore.${key}`, JSON.stringify(next)); } catch { /* storage blocked */ }
  }, [key]);
  return [value, save];
}

// Links inside a clickable row must not also toggle it
const stop = (e) => e.stopPropagation();

function ItemLink({ typeId, name, blueprint, size }) {
  // LP store blueprint copies have no market page
  if (blueprint) return <span className="lp-item"><Icon typeId={typeId} name={name} size={size} />{name}</span>;
  return (
    <Link href={`/market/${typeId}`} className="lp-item" onClick={stop}>
      <Icon typeId={typeId} name={name} size={size} />{name}
    </Link>
  );
}

/** The collapsed materials cell: a few icons and the total, the full list is in the expanded row. */
function MaterialsSummary({ items, cost }) {
  if (items.length === 0) return <span className="lp-muted">None</span>;
  return (
    <span className="lp-mats" title={items.map((r) => `${formatNumber(r.quantity)} × ${r.name}`).join("\n")}>
      <span className="lp-mats-icons" aria-hidden="true">
        {items.slice(0, ICON_STACK).map((r) => <Icon key={r.typeId} typeId={r.typeId} name={r.name} size={20} />)}
      </span>
      <span>
        {items.length} {items.length === 1 ? "item" : "items"}
        <span className="lp-muted">, {cost == null ? "unpriced" : formatCompact(cost)}</span>
      </span>
    </span>
  );
}

function storeHref(c, name) {
  return `/lpstore/${corpSlug(c.name)}?q=${encodeURIComponent(name)}`;
}

/** A searched offer's stores: one by name, or how many, from one faction where they share it. */
function StoresCell({ stores, name }) {
  if (stores.length === 1) return <Link href={storeHref(stores[0], name)} onClick={stop}>{stores[0].name}</Link>;
  const faction = stores.every((c) => c.factionName && c.factionName === stores[0].factionName) ? `${stores[0].factionName} ` : "";
  return <span title={stores.map((c) => c.name).join("\n")}>{stores.length} {faction}stores</span>;
}

/** Every store that has a searched offer, a few at first. */
function SoldBy({ stores, name }) {
  const [all, setAll] = useState(false);
  const shown = all ? stores : stores.slice(0, SOLD_BY_SHOWN);
  return (
    <p className="lp-detail-foot">
      Sold by{" "}
      {shown.map((c, i) => (
        <Fragment key={c.corporationId}>
          {i > 0 && ", "}
          <Link href={storeHref(c, name)}>{c.name}</Link>
        </Fragment>
      ))}
      {shown.length < stores.length && (
        <>
          {" "}
          <button type="button" className="link-button" onClick={() => setAll(true)}>+{stores.length - shown.length} more</button>
        </>
      )}
    </p>
  );
}

function OfferDetail({ o, mode, taxPct }) {
  const unit = mode === "buy" ? o.buyPrice : o.sellPrice;
  return (
    <div className="lp-detail">
      <section className="lp-detail-mats" aria-label="What the offer costs">
        <h3>What you hand in</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="num">Qty</th>
              <th scope="col" className="num">Jita sell</th>
              <th scope="col" className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="lp-detail-plain">Loyalty points</th>
              <td className="num">{formatNumber(o.lpCost)}</td>
              <td />
              <td />
            </tr>
            {o.akCost > 0 && (
              <tr>
                <th scope="row" className="lp-detail-plain">Analysis Kredits</th>
                <td className="num">{formatNumber(o.akCost)}</td>
                <td />
                <td />
              </tr>
            )}
            <tr>
              <th scope="row" className="lp-detail-plain">Store ISK cost</th>
              <td />
              <td />
              <td className="num">{formatIsk(o.iskCost)}</td>
            </tr>
            {o.requiredItems.map((r) => (
              <tr key={r.typeId}>
                <th scope="row"><ItemLink typeId={r.typeId} name={r.name} size={20} /></th>
                <td className="num">{formatNumber(r.quantity)}</td>
                <td className="num">{r.sellPrice == null ? <span className="lp-neg">No sell orders</span> : formatIsk(r.sellPrice)}</td>
                <td className="num">{r.sellPrice == null ? "—" : formatIsk(r.sellPrice * r.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>ISK you pay</th>
              <td className="num">{formatIsk(o.cost)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="lp-detail-math" aria-label="How ISK per LP is worked out">
        <h3>Where ISK / LP comes from</h3>
        {o.blueprint ? (
          <p className="lp-muted">
            Blueprint copies don&apos;t sell on the market, so their value is in what you build.
            Price the build in the <Link href="/calculator" onClick={stop}>industry calculator</Link>.
          </p>
        ) : (
          <dl className="lp-ledger">
            <div>
              <dt>{formatNumber(o.quantity)} × {unit == null ? "—" : formatIsk(unit)} {mode === "buy" ? "into Jita buy" : "on Jita sell"}</dt>
              <dd>{formatIsk(o.gross)}</dd>
            </div>
            <div>
              <dt>Tax and fees {formatNumber(taxPct)}%</dt>
              <dd>−{formatIsk(o.tax)}</dd>
            </div>
            <div>
              <dt>Store ISK cost</dt>
              <dd>−{formatIsk(o.iskCost)}</dd>
            </div>
            <div>
              <dt>Materials</dt>
              <dd>−{formatIsk(o.materials)}</dd>
            </div>
            <div className="lp-ledger-total">
              <dt>Profit</dt>
              <dd className={o.profit > 0 ? "lp-pos" : o.profit < 0 ? "lp-neg" : ""}>{formatIsk(o.profit)}</dd>
            </div>
            <div className="lp-ledger-result">
              <dt>÷ {formatNumber(o.lpCost)} LP</dt>
              <dd>{formatIsk(o.iskPerLp)} ISK / LP</dd>
            </div>
          </dl>
        )}
        {o.akCost > 0 && (
          <p className="lp-warning">
            <PiWarningBold aria-hidden="true" /> Also costs {formatNumber(o.akCost)} Analysis Kredits, which have no ISK price, so ISK / LP leaves them out.
          </p>
        )}
        {o.warning && <p className="lp-warning"><PiWarningBold aria-hidden="true" /> {o.warning}</p>}
        {o.stores && o.stores.length > 1 && <SoldBy stores={o.stores} name={o.name} />}
        {!o.blueprint && (
          <p className="lp-detail-foot">
            Best buy {formatIsk(o.buyPrice)}, lowest sell {formatIsk(o.sellPrice)}, {formatNumber(o.dailyVolume)} traded a day.{" "}
            <Link href={`/market/${o.typeId}`} onClick={stop}>Open in the market</Link>
          </p>
        )}
      </section>
    </div>
  );
}

// memo: opening one row re-renders that row, not all few hundred
const OfferRow = memo(function OfferRow({ o, open, onToggle, mode, taxPct, colSpan }) {
  const detailId = `lp-offer-${o.offerId}`;
  const toggle = () => onToggle(o.offerId);
  return (
    <Fragment>
      <tr className={`lp-row${open ? " is-open" : ""}`} onClick={toggle}>
        <td>
          <div className="lp-row-item">
            <button type="button" className="lp-toggle" aria-expanded={open} aria-controls={detailId}
                    aria-label={`${open ? "Hide" : "Show"} breakdown for ${o.name}`} onClick={(e) => { stop(e); toggle(); }}>
              <PiCaretRightBold aria-hidden="true" />
            </button>
            <ItemLink typeId={o.typeId} name={o.name} blueprint={o.blueprint} />
            {o.quantity > 1 && <span className="lp-qty">× {formatNumber(o.quantity)}</span>}
            {o.warning && <PiWarningBold className="lp-warn-icon" title={o.warning} aria-label="Price may not be real" />}
          </div>
        </td>
        {o.stores && <td className="lp-stores"><StoresCell stores={o.stores} name={o.name} /></td>}
        <td className="num">
          {formatNumber(o.lpCost)}
          {o.akCost > 0 && <span className="lp-ak"> + {formatNumber(o.akCost)} AK</span>}
        </td>
        <td className="num">{formatIsk(o.iskCost)}</td>
        <td><MaterialsSummary items={o.requiredItems} cost={o.materials} /></td>
        <td className="num">{o.blueprint ? <span className="lp-muted">Blueprint</span> : formatIsk(o.revenue)}</td>
        <td className={`num ${o.profit > 0 ? "lp-pos" : o.profit < 0 ? "lp-neg" : ""}`}>{formatIsk(o.profit)}</td>
        <td className="num lp-isk-lp">{formatIsk(o.iskPerLp)}</td>
        <td className={`num${o.dailyVolume === 0 ? " lp-muted" : ""}`}>{formatNumber(o.dailyVolume)}</td>
      </tr>
      {open && (
        <tr className="lp-detail-row" id={detailId}>
          <td colSpan={colSpan}><OfferDetail o={o} mode={mode} taxPct={taxPct} /></td>
        </tr>
      )}
    </Fragment>
  );
});

/**
 * The LP store tool. corporations, and on a store's page corporation and initialOffers (its offers without prices),
 * come from the server, so a store is in the HTML before its prices load.
 */
export default function LpStore({ corporations, corporation = null, initialOffers = null }) {
  const router = useRouter();
  const params = useSearchParams();
  const corpId = corporation?.corporationId ?? null;

  const [offers, setOffers] = useState(initialOffers ?? []);
  // loading: nothing to show yet | pricing: the catalog is shown, prices on the way | ready | error
  const [status, setStatus] = useState(initialOffers?.length ? "pricing" : "loading");
  const [query, setQuery] = useState(params.get("q") || "");
  const [mode, setMode] = useSetting("mode", "sell");
  const [customTax, setCustomTax] = useSetting("tax", null); // null: follow the default for the sell mode
  const [hideDead, setHideDead] = useSetting("hideDead", true);
  const [sort, setSort] = useState({ key: "iskPerLp", dir: -1 });
  const [expanded, setExpanded] = useState(() => new Set());
  // every store, when no corporation is picked
  // idle | loading (the last results stay up) | ready | tooMany | throttled | error
  const [found, setFound] = useState({ status: "idle", query: "", total: 0, offers: [] });

  useEffect(() => {
    if (!corpId) return;
    let current = true; // another store was opened meanwhile
    setOffers(initialOffers ?? []);
    setStatus(initialOffers?.length ? "pricing" : "loading");
    setExpanded(new Set());
    publicApi.get(`loyalty/corporations/${corpId}/offers`)
      .then((res) => { if (current) { setOffers(res.data); setStatus("ready"); } })
      .catch(() => { if (current) setStatus("error"); });
    return () => { current = false; };
    // initialOffers belongs to corpId; only another store reloads (not a ?q= change re-rendering the same page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpId]);

  // links between stores and the all-store search carry the item in ?q=
  const urlQuery = params.get("q") || "";
  useEffect(() => { setQuery(urlQuery); }, [urlQuery]);

  const searchQuery = corpId ? "" : query.trim();
  useEffect(() => {
    if (searchQuery.length < SEARCH_MIN_LENGTH) {
      setFound({ status: "idle", query: "", total: 0, offers: [] });
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      // the last results stay on screen until these arrive
      setFound((f) => ({ ...f, status: "loading", query: searchQuery }));
      publicApi.get("loyalty/search", { params: { q: searchQuery } })
        .then(({ data }) => {
          if (!current) return;
          const offers = data.offers.map(({ offer, stores }) => ({ ...offer, stores }));
          setExpanded(new Set());
          setFound({ status: data.total > offers.length ? "tooMany" : "ready", query: searchQuery, total: data.total, offers });
        })
        .catch((e) => {
          if (!current) return;
          setFound((f) => ({ ...f, status: e.response?.status === 429 ? "throttled" : "error", offers: [] }));
        });
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [searchQuery]);

  const filtering = query.trim() !== "";
  // an emptied field falls back to the default (its placeholder) rather than silently meaning 0%
  const tax = customTax == null || customTax === "" ? DEFAULT_TAX[mode] : Number(customTax) || 0;
  const { rows, hiddenCount } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = corpId ? offers : found.offers; // the search already matched its offers
    const matching = corpId ? source.filter((o) => !q || o.name.toLowerCase().includes(q)) : source;
    // a search for one item should find it even if it never trades
    const shown = hideDead && !q ? matching.filter((o) => o.blueprint || o.dailyVolume !== 0) : matching;
    const valued = shown.map((o) => ({ ...o, ...valueOffer(o, { mode, taxPct: tax }), warning: marketWarning(o) }));
    return { rows: sortRows(valued, sort.key, sort.dir), hiddenCount: matching.length - shown.length };
  }, [corpId, offers, found.offers, query, mode, tax, hideDead, sort]);

  // a link to an item (?q=) lands with it already open: the offer of that exact name, or the only match
  const viewStatus = corpId ? status : found.status;
  useEffect(() => {
    if (viewStatus !== "ready" || !urlQuery) return;
    const exact = rows.filter((o) => o.name.toLowerCase() === urlQuery.toLowerCase());
    const open = exact.length ? exact : rows.length === 1 ? rows : [];
    if (open.length) setExpanded(new Set(open.map((o) => o.offerId)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewStatus]);

  const searching = !corpId && found.status === "loading";
  const showTable = corpId
    ? status === "ready" || (offers.length > 0 && status !== "loading")
    : found.status === "ready" || (searching && found.offers.length > 0);
  const colSpan = COLUMNS.length + (corpId ? 1 : 2);
  const groups = useMemo(() => groupCorporations(corporations || []), [corporations]);

  function pickCorporation(id) {
    const c = corporations.find((x) => x.corporationId === id);
    setQuery("");
    router.push(c ? `/lpstore/${corpSlug(c.name)}` : "/lpstore", { scroll: false });
  }

  function searchAllStores() {
    router.push(`/lpstore?q=${encodeURIComponent(query.trim())}`, { scroll: false });
  }

  function sortBy(key) {
    setSort((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: -1 }));
  }

  const toggle = useCallback((offerId) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(offerId)) next.delete(offerId); else next.add(offerId);
      return next;
    });
  }, []);

  return (
    <div className="lp-store">
      <div className="lp-controls">
        <Form.Group controlId="lp-corp" className="lp-control-corp">
          <Form.Label>Corporation</Form.Label>
          <Form.Select value={corpId || ""} onChange={(e) => pickCorporation(Number(e.target.value))} disabled={!corporations?.length}>
            <option value="">{corporations ? "Choose a corporation" : "Stores unavailable"}</option>
            {groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.corporations.map((c) => (
                  <option key={c.corporationId} value={c.corporationId}>
                    {/* the mixed groups name each corporation's faction */}
                    {c.name}{g.mixed && c.factionName && c.factionName !== c.name ? `, ${c.factionName}` : ""} ({c.offerCount})
                  </option>
                ))}
              </optgroup>
            ))}
          </Form.Select>
        </Form.Group>
        <Form.Group controlId="lp-filter">
          <Form.Label>Find an item</Form.Label>
          <Form.Control type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                        placeholder={corpId ? "Filter this store" : "Search every store"} />
        </Form.Group>
        <Form.Group controlId="lp-mode">
          <Form.Label>Sell by</Form.Label>
          <Form.Select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="sell">Sell order (Jita sell)</option>
            <option value="buy">Instant sell (Jita buy)</option>
          </Form.Select>
        </Form.Group>
        <Form.Group controlId="lp-tax">
          <Form.Label>Tax and fees %</Form.Label>
          <Form.Control type="number" min="0" max="100" step="0.01" value={customTax ?? DEFAULT_TAX[mode]}
                        placeholder={String(DEFAULT_TAX[mode])} onChange={(e) => setCustomTax(e.target.value)} />
        </Form.Group>
        {/* a search shows every match, traded or not */}
        <Form.Check id="lp-hide-dead" className="lp-control-check" checked={hideDead && !filtering} disabled={filtering}
                    onChange={(e) => setHideDead(e.target.checked)}
                    label={filtering ? "Hide items with no trades this week (off while searching)" : "Hide items with no trades this week"} />
      </div>

      {corporations?.length === 0 && (
        <div className="empty-state">
          <p className="empty-state-title">LP stores are still loading</p>
          <p>The store list is fetched from ESI when the server starts. Try again in a minute.</p>
        </div>
      )}

      {!corpId && corporations?.length > 0 && found.status === "idle" && (
        <div className="empty-state">
          <p className="empty-state-title">Pick a corporation, or search every store for an item</p>
          <p>Every offer is priced at Jita 4-4 and ranked by ISK per LP after the store&apos;s ISK cost and required items. Open any row to see the full breakdown.</p>
        </div>
      )}

      {searching && found.offers.length === 0 && (
        <div className="empty-state" role="status">
          <p className="empty-state-title">Searching every store for “{found.query}”…</p>
          <p>Items nobody has looked at in a while need their Jita orders fetched first, which can take a few seconds.</p>
        </div>
      )}

      {!corpId && found.status === "tooMany" && (
        <div className="empty-state" role="status">
          <p className="empty-state-title">{formatNumber(found.total)} offers match “{found.query}”</p>
          <p>Type more of the item name, or pick a corporation to see its whole store.</p>
        </div>
      )}

      {!corpId && found.status === "throttled" && (
        <div className="empty-state">
          <p className="empty-state-title">Too many searches in a row</p>
          <p>Wait a minute, then change the search to try again.</p>
        </div>
      )}

      {!corpId && found.status === "error" && (
        <div className="empty-state">
          <p className="empty-state-title">Couldn&apos;t search the stores</p>
          <p>ESI may be slow right now. Change the search to try again.</p>
        </div>
      )}

      {corpId && status === "loading" && (
        <div className="empty-state" role="status">
          <p className="empty-state-title">Pricing {corporation.name}&apos;s {formatNumber(corporation.offerCount)} offers…</p>
          <p>The first look at a store in a while fetches every item&apos;s Jita orders, which can take up to a minute.</p>
        </div>
      )}

      {corpId && status === "error" && offers.length === 0 && (
        <div className="empty-state">
          <p className="empty-state-title">Couldn&apos;t load this store</p>
          <p>ESI may be slow right now. Reload the page to try again.</p>
        </div>
      )}

      {showTable && (
        <>
          <p className="lp-count" aria-live="polite">
            {rows.length} {rows.length === 1 ? "offer" : "offers"}
            {!corpId && " across all stores"}
            {hiddenCount > 0 && <>, {hiddenCount} with no trades this week hidden</>}
            {searching && <>. Searching for “{found.query}”…</>}
            {corpId && status === "pricing" && <>. Fetching Jita prices, which takes up to a minute for a store nobody has opened in a while.</>}
            {corpId && status === "error" && <span className="lp-neg">. Couldn&apos;t load Jita prices, reload the page to try again.</span>}
            {corpId && query.trim().length >= SEARCH_MIN_LENGTH && (
              <>. <button type="button" className="link-button" onClick={searchAllStores}>Search all stores for “{query.trim()}”</button></>
            )}
          </p>
          <div className="table-scroll">
            <Table size="sm" className="lp-table">
              <thead>
                <tr>
                  <th>Item</th>
                  {!corpId && <th>Store</th>}
                  {COLUMNS.map(({ key, label }) => {
                    const active = key && sort.key === key;
                    return (
                      <th key={label} className={key ? "num" : undefined}
                          aria-sort={active ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                        {key ? (
                          <button type="button" className={`lp-sort${active ? " is-active" : ""}`} onClick={() => sortBy(key)}>
                            {label}{active ? (sort.dir > 0 ? " ▲" : " ▼") : ""}
                          </button>
                        ) : label}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <OfferRow key={o.offerId} o={o} open={expanded.has(o.offerId)} onToggle={toggle}
                            mode={mode} taxPct={tax} colSpan={colSpan} />
                ))}
              </tbody>
            </Table>
            {rows.length === 0 && !searching && (
              <p className="lp-none">
                {!corpId ? `No LP store sells an item called “${found.query}”.`
                  : offers.length ? `No offers match “${query}”.` : "This corporation has no LP store."}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
