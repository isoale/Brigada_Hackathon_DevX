import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assetFullId,
  assetLabel,
  decodeAssetName,
  formatUnits,
  parseUnits,
  validAsset,
} from "./lib/asset.ts";

const P = "55".repeat(28);

test("assetLabel muestra ADA, el nombre del token o un prefijo", () => {
  assert.equal(decodeAssetName("5553444d"), "USDM");
  assert.equal(decodeAssetName("00ff"), null);
  assert.equal(assetLabel({ assetPolicy: "", assetName: "" }), "ADA");
  assert.equal(assetLabel({ assetPolicy: P, assetName: "5553444d" }), "USDM");
  assert.equal(assetLabel({ assetPolicy: P, assetName: "00ff" }), "token 00ff…");
  assert.ok(assetFullId({ assetPolicy: P, assetName: "5553444d" }).includes(P));
});

test("formatUnits y parseUnits respetan los decimales del token", () => {
  assert.equal(formatUnits(1_234_560_000n, 6, 2), "1.234,56");
  assert.equal(formatUnits(1234n, 0, 2), "1.234");
  assert.equal(formatUnits(12345n, 2, 2), "123,45");
  assert.equal(parseUnits("12,5", 6), 12_500_000n);
  assert.equal(parseUnits("7", 0), 7n);
  assert.equal(parseUnits("1.5", 0), 0n);
  assert.equal(parseUnits("abc", 6), 0n);
});

test("parseUnits(formatUnits(x)) == x (2.000 casos aleatorios)", () => {
  for (let i = 0; i < 2000; i++) {
    const dec = i % 9;
    const units = BigInt(Math.floor(Math.random() * 1e12));
    const text = formatUnits(units, dec, dec).replace(/\./g, "");
    assert.equal(parseUnits(text, dec), units);
  }
});

test("validAsset exige policy de 56 hex y nombre hex", () => {
  assert.equal(validAsset(P, "5553444d"), null);
  assert.notEqual(validAsset("abc", ""), null);
  assert.notEqual(validAsset(P, "zz"), null);
});
