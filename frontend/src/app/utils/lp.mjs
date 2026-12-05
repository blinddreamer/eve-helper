// LP store maths. Prices come from the backend per unit at Jita 4-4; null means no such order.

/**
 * What an offer is worth per LP spent. mode "sell" lists a sell order at the lowest sell price,
 * "buy" sells instantly into the best buy order; taxPct (sales tax and fees) comes off the sale.
 * Required items are bought from the cheapest sell order. Any missing price makes the result null.
 */
export function valueOffer(offer, { mode = "sell", taxPct = 0 } = {}) {
  const unit = mode === "buy" ? offer.buyPrice : offer.sellPrice;
  const required = offer.requiredItems || [];
  const materials = required.some((r) => r.sellPrice == null)
    ? null
    : required.reduce((sum, r) => sum + r.sellPrice * r.quantity, 0);
  const cost = materials == null ? null : offer.iskCost + materials;
  const gross = unit == null ? null : unit * offer.quantity;
  const tax = gross == null ? null : gross * (taxPct / 100);
  if (gross == null || cost == null) return { gross, tax, materials, revenue: null, cost, profit: null, iskPerLp: null };
  const revenue = gross - tax;
  const profit = revenue - cost;
  return { gross, tax, materials, revenue, cost, profit, iskPerLp: offer.lpCost > 0 ? profit / offer.lpCost : null };
}

/**
 * Why the sell price may not be real: nothing traded this week, or the lowest sell sits far above the best buy
 * (a lone overpriced listing). null when the market looks normal.
 */
export function marketWarning(offer) {
  if (offer.blueprint || offer.sellPrice == null) return null;
  if (offer.dailyVolume === 0) return "Nothing traded in Jita this week, so the sell price may never fill.";
  if (offer.buyPrice != null && offer.sellPrice > offer.buyPrice * 3) {
    return `The lowest sell is ${Math.round(offer.sellPrice / offer.buyPrice)}× the best buy order, so it may not be a real price.`;
  }
  return null;
}

// ESI faction ids. The four empires and CONCORD keep their own group; pirate factions share one.
const EMPIRES = [500003, 500001, 500004, 500002]; // Amarr, Caldari, Gallente, Minmatar
const CONCORD = 500006;
const PIRATES = new Set([500011, 500012, 500010, 500019, 500020]); // Angel, Blood Raider, Guristas, Sansha, Serpentis

/**
 * Corporations (already sorted by name) grouped for the store picker: empires first, then CONCORD,
 * pirate factions, and everyone else. Empty groups are left out.
 */
export function groupCorporations(corporations) {
  const groups = [
    ...EMPIRES.map((id) => ({ label: null, match: (c) => c.factionId === id })),
    { label: "CONCORD", match: (c) => c.factionId === CONCORD },
    { label: "Pirate factions", mixed: true, match: (c) => PIRATES.has(c.factionId) },
    { label: "Other factions", mixed: true, match: () => true },
  ];
  const placed = new Set();
  return groups
    .map(({ label, mixed = false, match }) => {
      const members = corporations.filter((c) => !placed.has(c.corporationId) && match(c));
      members.forEach((c) => placed.add(c.corporationId));
      return { label: label || members[0]?.factionName, mixed, corporations: members };
    })
    .filter((g) => g.corporations.length > 0);
}

/** Sort rows by a numeric field; rows without a value always go last. dir: 1 ascending, -1 descending. */
export function sortRows(rows, key, dir) {
  return [...rows].sort((a, b) => {
    if (a[key] == null) return b[key] == null ? 0 : 1;
    if (b[key] == null) return -1;
    return (a[key] - b[key]) * dir;
  });
}

/** A corporation's URL slug: "Mordu's Legion" -> "mordus-legion". */
export function corpSlug(name) {
  return name
    .normalize("NFKD").replace(/[̀-ͯ]/g, "") // accents
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
