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

test("formatAdaExact: el total de la revisión suma exacto sus partes", async () => {
  const { formatAdaExact } = await import("./lib/format.ts");
  const total = 100_000_000n, fee = 1_000_000n, deposit = 3_000_000n, net = 485_253n;
  const parse = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));
  const shown = formatAdaExact(total + fee + deposit + net);
  assert.equal(parse(shown), 104.485253);
  assert.equal(
    parse(shown),
    Number((parse(formatAdaExact(total)) + parse(formatAdaExact(fee)) + parse(formatAdaExact(deposit)) + parse(formatAdaExact(net, 6))).toFixed(6)),
  );
  // Sin decimales sobrantes, pero al menos 2.
  assert.equal(parse(formatAdaExact(3_000_000n)), 3);
  assert.match(formatAdaExact(3_000_000n), /[.,]00$/);
  assert.match(formatAdaExact(370_370n), /0[.,]37037$/);
  // Nunca redondea hacia abajo un lovelace.
  for (let l = 0n; l < 3000n; l += 7n) assert.equal(Math.round(parse(formatAdaExact(1_000_000n + l)) * 1e6), 1_000_000 + Number(l));
});
