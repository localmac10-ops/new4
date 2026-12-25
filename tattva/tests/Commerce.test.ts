import test from "node:test";
import assert from "node:assert/strict";

import { createUnconfiguredStoreAdapter } from "../src/services/commerce/UnconfiguredStoreAdapter.ts";

test("a store build without keys never sells or grants anything", async () => {
  const store = createUnconfiguredStoreAdapter(false, true);
  assert.equal(await store.isEntitled(), false);
  assert.deepEqual(await store.purchase("annualTrial"), { type: "unavailable" });
  assert.equal(await store.isEntitled(), false);
});

test("a preview purchase unlocks the app and survives a restart", async () => {
  const store = createUnconfiguredStoreAdapter(true, false);
  assert.equal(await store.isEntitled(), false);
  assert.deepEqual(await store.purchase("annualTrial"), { type: "purchased" });
  assert.equal(await store.isEntitled(), true);
  assert.equal(await createUnconfiguredStoreAdapter(true, true).isEntitled(), true);
});

test("a streak restore never unlocks the app", async () => {
  const store = createUnconfiguredStoreAdapter(true, false);
  assert.deepEqual(await store.purchase("streakRestore"), { type: "purchased" });
  assert.equal(await store.isEntitled(), false);
});
