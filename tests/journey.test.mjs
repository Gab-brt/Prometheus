import { test } from "node:test";
import assert from "node:assert/strict";
import { points, sequence, itinerary, paths } from "../src/journey.mjs";
test("Les validations 0.1 restent acquises sans compter l’examen deux fois", () => {
  const legacy = { see: true, quiz: true, write: true, solo: true };
  const previous = itinerary(2, legacy);
  assert.equal(previous.count, 3);
  assert.equal(previous.path[previous.current][0], "range");
  assert.equal(points({ 2: legacy }), 150);
  assert.equal(itinerary(1, legacy).complete, true);
});
test("Parcours complet et répétition sans gain supplémentaire", () => {
  const earned = {};
  for (const [key] of paths[2]) {
    const before = itinerary(2, earned);
    assert.equal(before.path[before.current][0], key);
    earned[key] = true;
  }
  assert.equal(itinerary(2, earned).complete, true);
  assert.equal(points({ 2: earned }), 350);
});
test("range avec borne exclue, pas négatif et pas nul", () => {
  assert.deepEqual(sequence(2, 10, 3), [2, 5, 8]);
  assert.deepEqual(sequence(5, 0, -2), [5, 3, 1]);
  assert.deepEqual(sequence(1, 7, 0), []);
});
