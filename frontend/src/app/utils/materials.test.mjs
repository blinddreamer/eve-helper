// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateQuantity, generateCopyText, getExcess, massUpdateStatus, mergeByName } from "./materials.mjs";

// Ship needs 2 Plates + 100 Tritanium; Plates (built, batches of 5) need 10 Tritanium each.
const ship = { name: "Ship", tier: 1, selectedForCraft: true, materialsList: [
  { name: "Plate", quantity: 2, isCreatable: true },
  { name: "Tritanium", quantity: 100 },
] };
const plate = { name: "Plate", tier: 2, selectedForCraft: true, craftQuantity: 5, jobsCount: 1, materialsList: [
  { name: "Tritanium", quantity: 20 },
] };
const list = [ship, plate];

test("quantity sums every selected blueprint's need", () => {
  assert.equal(calculateQuantity(list, "Tritanium"), 120);
  assert.equal(calculateQuantity([ship, { ...plate, selectedForCraft: false }], "Tritanium"), 100);
});

test("excess is whole batches minus what's needed", () => {
  assert.equal(getExcess(list, { name: "Plate" }), 3);
  assert.equal(getExcess(list, { name: "Tritanium" }), 0);
});

test("copy text lists bought materials once, through built ones", () => {
  assert.equal(generateCopyText(list, [ship]), "Tritanium 120 \n");
  assert.equal(generateCopyText([ship], [ship]), "Plate 2 \nTritanium 100 \n");
});

test("mass update is done when every buildable input is selected", () => {
  assert.equal(massUpdateStatus(list, 2), true);
  assert.equal(massUpdateStatus([ship], 2), false);
});

test("merge sums duplicates in first-seen order without touching the input", () => {
  const input = [{ name: "A", quantity: 1 }, { name: "B", quantity: 2 }, { name: "A", quantity: 3 }];
  assert.deepEqual(mergeByName(input), [{ name: "A", quantity: 4 }, { name: "B", quantity: 2 }]);
  assert.equal(input[0].quantity, 1);
});
