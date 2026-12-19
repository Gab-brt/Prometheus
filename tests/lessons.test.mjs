import { test } from "node:test";
import assert from "node:assert/strict";
import { passages } from "../src/practice.mjs";
import { review, lessons } from "../src/lessons.mjs";
test("le texte à trous conserve la page et la réponse", () => {
  const qs = passages(
    "— Page 4 —\nUne fonction contient une suite de commandes.\n— Page 6 —\nUne boucle répète un traitement plusieurs fois.",
  );
  assert.deepEqual(
    qs.map((q) => q.page),
    [4, 6],
  );
  for (const q of qs) {
    assert(q.gap.includes("______"));
    assert(q.choices.includes(q.word));
    assert.equal(q.choices.length, 3);
  }
});
test("révisions espacées et reprise après oubli", () => {
  let c = review(null, true, 0);
  assert.equal(c.due, 86400000);
  c = review(c, true, 0);
  assert.equal(c.due, 259200000);
  assert.equal(review(c, false, 0).due, 600000);
});
test("cohérence des étapes", () => {
  for (const l of lessons) {
    assert.equal(l.notes.length, l.lines.length);
    assert.equal(l.notes.length, l.values.length);
    assert(l.need.test(l.answer));
  }
});
