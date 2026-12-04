import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChain, tierTime, totalBuildTime } from "./pi.mjs";

// P0 water -> P1 "Water" (3000 P0 -> 20 P1, 30 min) ; two P2s each made from 40 P1 Water (5 per 1 h cycle)
const piList = [
  { id: 1, name: "Aqueous Liquids", type: 1, price: 2 },
  { id: 2, name: "Water", type: 2, quantity: 20, cycleTime: 1800, dependencies: [{ typeID: 1, quantity: 3000, isInput: true }] },
  { id: 3, name: "Coolant", type: 3, quantity: 5, cycleTime: 3600, dependencies: [{ typeID: 2, quantity: 40, isInput: true }] },
  { id: 4, name: "Rocket Fuel", type: 3, quantity: 5, cycleTime: 3600, dependencies: [{ typeID: 2, quantity: 40, isInput: true }] },
  { id: 5, name: "Product", type: 4, quantity: 3, cycleTime: 3600, dependencies: [
    { typeID: 3, quantity: 10, isInput: true },
    { typeID: 4, quantity: 10, isInput: true },
  ] },
];

test("chain quantities follow whole cycles down the tree", () => {
  const chain = buildChain(piList, "Product", 3, {});
  const coolant = chain.find((i) => i.name === "Coolant");
  assert.equal(coolant.requiredQuantity, 10);
  assert.equal(coolant.cyclesNeeded, 2);
  const water = chain.filter((i) => i.name === "Water");
  assert.equal(water.length, 2); // one branch per P2
  assert.equal(water[0].requiredQuantity, 80);
  assert.equal(chain[0].tier, 4); // highest tier first
});

test("a tier's factories are shared by all of its products", () => {
  const chain = buildChain(piList, "Product", 3, { 3: 2 });
  // two P2 products, 2 cycles each = 4 cycles over 2 factories = 2 cycles of 1 h
  assert.equal(tierTime(chain, 3, { 3: 2 }), 7200);
  // without the extra factory: 4 cycles of 1 h
  assert.equal(tierTime(chain, 3, {}), 14400);
});

test("the summary total is the sum of the tier rows", () => {
  const factories = { 2: 2, 3: 2 };
  const chain = buildChain(piList, "Product", 3, factories);
  const tiers = [...new Set(chain.map((i) => i.tier))];
  const sumOfRows = tiers.reduce((s, t) => s + tierTime(chain, t, factories), 0);
  assert.equal(totalBuildTime(chain, factories), sumOfRows);
  assert.equal(tierTime(chain, 1, factories), 0); // raw materials take no factory time
});

test("unknown product gives an empty chain", () => {
  assert.deepEqual(buildChain(piList, "Nope", 1, {}), []);
});
