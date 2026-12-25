import test from "node:test";
import assert from "node:assert/strict";

import { orderedQuitlines, QuitlineCopy, Quitlines } from "../src/core/copy/QuitlineCopy.ts";

const order = (locale: string) => orderedQuitlines(locale).map((q) => q.region);
const REGISTRY_ORDER = ["US", "GB", "IN", "CA", "AU"];

test("the five quitlines carry the approved numbers and dial strings", () => {
  assert.deepEqual(
    Quitlines.map((q) => [q.country, q.number, q.dial]),
    [
      ["United States", "1-800-QUIT-NOW", "18007848669"],
      ["England", "0300 123 1044", "03001231044"],
      ["India", "1800-11-2356", "1800112356"],
      ["Canada", "1-866-366-3667", "18663663667"],
      ["Australia", "13 7848", "137848"],
    ],
  );
});

test("the device region's quitline comes first, then the rest", () => {
  assert.deepEqual(order("en-US"), REGISTRY_ORDER);
  assert.deepEqual(order("en-GB"), ["GB", "US", "IN", "CA", "AU"]);
  assert.deepEqual(order("hi-IN"), ["IN", "US", "GB", "CA", "AU"]);
  assert.deepEqual(order("fr-CA"), ["CA", "US", "GB", "IN", "AU"]);
  assert.deepEqual(order("en-AU"), ["AU", "US", "GB", "IN", "CA"]);
  // A script before the region, an underscore, and extensions after it.
  assert.equal(order("hi-Latn-IN")[0], "IN");
  assert.equal(order("en_AU")[0], "AU");
  assert.equal(order("en-GB-u-hc-h23")[0], "GB");
});

test("a locale with no listed region keeps every quitline in the usual order", () => {
  // "ca" alone is the Catalan language, not Canada.
  for (const locale of ["de-DE", "es-419", "en", "ca", "en-u-ca-gregory", ""]) {
    assert.deepEqual(order(locale), REGISTRY_ORDER, locale);
  }
});

test("only the toll-free numbers say so, and nothing promises a free call", () => {
  assert.deepEqual(
    Quitlines.filter((q) => q.cost === "Toll-free").map((q) => q.region),
    ["US", "IN", "CA"],
  );
  for (const line of [...Object.values(QuitlineCopy), ...Quitlines.map((q) => q.cost)]) {
    assert.doesNotMatch(line, /free call|call.*for free/i);
  }
});
