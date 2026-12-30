import assert from "node:assert/strict";
import { test } from "node:test";
import { directory, cardsFor } from "../src/features/directory/destinations.ts";

const deny = () => ({ visible: false, enter: false, preview: false });
test("one ordered directory, seven distinct scenes, only staff can enter Admin", () => {
  const cards = cardsFor([...directory].reverse(), true, deny);
  assert.deepEqual(cards.map(item=>item.title), ["THE HEAVENS", "THE REALMS", "WORLDS", "ADMIN", "THE COMMONS", "CONVERGENCE", "SHOP"]);
  assert.deepEqual(cards.map(item=>item.order), [1,2,3,4,5,6,7]);
  for (const field of ["id", "scene", "route"]) assert.equal(new Set(directory.map(item=>item[field])).size, 7);
  assert.ok(cards.every(c=>!c.href && c.status===(c.id==="admin"?"available":["commons","heavens"].includes(c.id)?"in-development":"coming-soon") && c.help && c.subtitle && c.description));
  assert.deepEqual(cardsFor(directory, false, deny), []);
});
test("review visibility cannot authorize navigation for any status", () => {
  for (const status of ["coming-soon","in-development","available"]) {
    for (const visible of [true,false]) for (const preview of [true,false]) for (const enter of [true,false]) {
      const item = { ...directory[0], status };
      const [card] = cardsFor([item], true, () => ({ visible, enter, preview }));
      const allowed = visible && (status === "available" ? enter : status === "in-development" && preview);
      assert.equal(card.href, allowed ? item.route : undefined);
      assert.equal("route" in card, false);
    }
  }
});
