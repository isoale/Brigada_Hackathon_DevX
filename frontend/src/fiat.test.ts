import assert from "node:assert/strict";
import { test } from "node:test";

import { adaFromLovelace, formatFiat } from "./lib/fiat.ts";

test("adaFromLovelace convierte lovelace a ADA", () => {
  assert.equal(adaFromLovelace(1_000_000n), 1);
  assert.equal(adaFromLovelace(500_000n), 0.5);
});

test("formatFiat devuelve null sin cotización", () => {
  assert.equal(formatFiat(1_000_000n, null, "usd"), null);
});

test("formatFiat formatea USD y ARS", () => {
  const usd = formatFiat(1_000_000n, { usd: 0.5, ars: 1000 }, "usd");
  const ars = formatFiat(1_000_000n, { usd: 0.5, ars: 1000 }, "ars");
  assert.ok(usd !== null && usd.includes("$"));
  // La representación de ARS depende del ICU (ARS…, $…); basta con que exista.
  assert.ok(ars !== null && ars.length > 0);
});

test("formatFiat no se rompe con valores raros", () => {
  // 0 ADA se formatea como $0.00 (no null).
  const zero = formatFiat(0n, { usd: 0.5, ars: 1000 }, "usd");
  assert.ok(zero !== null && zero.includes("$"));
});
