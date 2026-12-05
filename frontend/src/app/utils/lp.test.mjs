import { test } from "node:test";
import assert from "node:assert/strict";
import { valueOffer, marketWarning, groupCorporations, sortRows, corpSlug } from "./lp.mjs";

// 10 units for 2,000 LP + 100,000 ISK + 2 tags at 50,000 each
const offer = {
  quantity: 10, lpCost: 2000, iskCost: 100_000,
  sellPrice: 100_000, buyPrice: 80_000,
  requiredItems: [{ quantity: 2, sellPrice: 50_000 }],
};

test("ISK/LP is profit after store ISK and required items, per LP", () => {
  const v = valueOffer(offer, { mode: "sell" });
  assert.equal(v.revenue, 1_000_000);
  assert.equal(v.cost, 200_000);
  assert.equal(v.profit, 800_000);
  assert.equal(v.iskPerLp, 400);
});

test("instant sell uses the buy price and tax comes off the sale", () => {
  const v = valueOffer(offer, { mode: "buy", taxPct: 10 });
  assert.equal(v.revenue, 720_000);
  assert.equal(v.iskPerLp, 260);
});

test("a missing price leaves the offer unvalued instead of overstating it", () => {
  assert.equal(valueOffer({ ...offer, sellPrice: null }).iskPerLp, null);
  const noTag = valueOffer({ ...offer, requiredItems: [{ quantity: 2, sellPrice: null }] });
  assert.equal(noTag.iskPerLp, null);
  assert.equal(noTag.cost, null);
});

test("the breakdown parts add up to the profit", () => {
  const v = valueOffer(offer, { mode: "sell", taxPct: 10 });
  assert.equal(v.gross, 1_000_000);
  assert.equal(v.tax, 100_000);
  assert.equal(v.materials, 100_000);
  assert.equal(v.gross - v.tax - offer.iskCost - v.materials, v.profit);
});

test("a lone overpriced sell or a dead market is flagged", () => {
  // the Imperial Navy Dual Heavy Pulse Laser case: 260M sell, 2.2M buy, no trades
  const laser = { sellPrice: 260_000_000, buyPrice: 2_247_000, dailyVolume: 5, requiredItems: [] };
  assert.match(marketWarning(laser), /116× the best buy/);
  assert.match(marketWarning({ ...laser, dailyVolume: 0 }), /Nothing traded/);
  assert.equal(marketWarning(offer), null);
  assert.equal(marketWarning({ ...laser, blueprint: true }), null);
});

test("corporations group by empire, CONCORD, pirates and the rest", () => {
  const corp = (id, name, factionId, factionName) => ({ corporationId: id, name, factionId, factionName });
  const groups = groupCorporations([
    corp(1, "24th Imperial Crusade", 500003, "Amarr Empire"),
    corp(2, "Archangels", 500011, "Angel Cartel"),
    corp(3, "DED", 500006, "CONCORD Assembly"),
    corp(4, "Guristas", 500010, "Guristas Pirates"),
    corp(5, "Outer Ring Excavations", 500014, "ORE"),
    corp(6, "Tribal Liberation Force", 500002, "Minmatar Republic"),
    corp(7, "Mystery Corp", null, null),
  ]);
  assert.deepEqual(
    groups.map((g) => [g.label, g.corporations.map((c) => c.corporationId)]),
    [
      ["Amarr Empire", [1]],
      ["Minmatar Republic", [6]],
      ["CONCORD", [3]],
      ["Pirate factions", [2, 4]],
      ["Other factions", [5, 7]],
    ]
  );
});

test("rows without a value sort last either way", () => {
  const rows = [{ v: null }, { v: 1 }, { v: 3 }];
  assert.deepEqual(sortRows(rows, "v", -1).map((r) => r.v), [3, 1, null]);
  assert.deepEqual(sortRows(rows, "v", 1).map((r) => r.v), [1, 3, null]);
});

test("corporation slugs drop apostrophes, dots and accents", () => {
  assert.equal(corpSlug("Mordu's Legion"), "mordus-legion");
  assert.equal(corpSlug("Inner Zone Shipping"), "inner-zone-shipping");
  assert.equal(corpSlug("Ytiri"), "ytiri");
  assert.equal(corpSlug("Zero-G Research Firm"), "zero-g-research-firm");
  assert.equal(corpSlug("Caldari Funds Unlimited."), "caldari-funds-unlimited");
});
