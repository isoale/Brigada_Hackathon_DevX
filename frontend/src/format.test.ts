import assert from "node:assert/strict";
import { test } from "node:test";

import { accrued, formatAda, shortAddr } from "./lib/format.ts";

test("formatAda redondea lovelace a ADA con coma decimal", () => {
  assert.equal(formatAda(1_500_000n, 2), "1,50");
  assert.equal(formatAda(0n, 6), "0,000000");
  assert.equal(formatAda(12_340_000n, 3), "12,340");
  assert.equal(formatAda(12_340_000n, 0), "12");
});

test("accrued es lineal y está acotado", () => {
  assert.equal(accrued(100n, 0, 100, 50), 50n);
  assert.equal(accrued(100n, 0, 100, 0), 0n);
  assert.equal(accrued(100n, 0, 100, 200), 100n);
  assert.equal(accrued(100n, 10, 110, 105), 95n);
});

test("shortAddr trunca direcciones largas", () => {
  const addr = "addr_test1vqg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zygxrcya6";
  assert.equal(shortAddr(addr), "addr_test1vqg3…ygxrcya6");
  assert.equal(shortAddr("corta"), "corta");
});
