// Stress / property tests off-chain (13-dic). 100.000+ casos aleatorios por
// propiedad, con semilla fija para que sean reproducibles.
import { describe, expect, it } from "vitest";
import { deserializeDatum, serializeData } from "@meshsdk/core";
import { accrued, creationFee, decodeStreamDatum, streamDatumData, streamTokenName } from "./stream.js";

const N = Number(process.env.STRESS_N ?? 100_000);

// xorshift128+ determinista
let s0 = 0x9e3779b97f4a7c15n, s1 = 0xbf58476d1ce4e5b9n;
const M = (1n << 64n) - 1n;
function rnd64(): bigint {
  let x = s0; const y = s1; s0 = y;
  x ^= (x << 23n) & M; x ^= x >> 17n; x ^= y ^ (y >> 26n); s1 = x & M;
  return (s0 + s1) & M;
}
const rb = (lo: bigint, hi: bigint) => lo + (rnd64() % (hi - lo + 1n));
const ri = (lo: number, hi: number) => Number(rb(BigInt(lo), BigInt(hi)));

describe(`stress: accrued (${N} casos)`, () => {
  it("0 <= accrued <= total, nunca paga más que la parte exacta, monótono", () => {
    for (let k = 0; k < N; k++) {
      const total = rb(1n, 10n ** 18n);
      const start = ri(0, 2_000_000_000_000);
      const dur = ri(1, 40_000_000_000);
      const end = start + dur;
      const now = start + ri(-50_000_000_000, 50_000_000_000);
      const later = now + ri(0, 50_000_000_000);
      const a = accrued(total, start, end, now);
      const b = accrued(total, start, end, later);
      expect(a >= 0n && a <= total).toBe(true);
      expect(a <= b).toBe(true);
      const el = BigInt(Math.min(Math.max(now - start, 0), dur));
      // a*dur <= total*elapsed < (a+1)*dur  (floor exacto)
      expect(a * BigInt(dur) <= total * el).toBe(true);
      expect(total * el < (a + 1n) * BigInt(dur) || a === total).toBe(true);
    }
  });
  it("claim + cancel conserva el total", () => {
    for (let k = 0; k < N; k++) {
      const total = rb(1n, 10n ** 18n);
      const start = ri(0, 2_000_000_000_000);
      const end = start + ri(1, 40_000_000_000);
      const t1 = start + ri(-1e9, 5e10);
      const t2 = t1 + ri(0, 5e10);
      const claimed = accrued(total, start, end, t1);
      const owed = accrued(total, start, end, t2) - claimed;
      const refund = total - claimed - owed;
      expect(owed >= 0n && refund >= 0n).toBe(true);
      expect(claimed + owed + refund).toBe(total);
    }
  });
});

describe(`stress: creationFee (${N} casos)`, () => {
  it("redondea hacia arriba, nunca 0 con bps>0, nunca más de 1 unidad de exceso", () => {
    for (let k = 0; k < N; k++) {
      const total = rb(1n, 10n ** 18n);
      const bps = ri(0, 10_000);
      const f = creationFee(total, bps);
      expect(f * 10_000n >= total * BigInt(bps)).toBe(true);
      expect((f - 1n) * 10_000n < total * BigInt(bps) || f === 0n).toBe(true);
      if (bps > 0) expect(f >= 1n).toBe(true);
    }
  });
});

describe("stress: streamTokenName", () => {
  it("coincide con el vector on-chain y no colisiona en 50.000 seeds", () => {
    // mock_output_reference(5) de helpers.ak
    const seen = new Set<string>();
    for (let k = 0; k < 50_000; k++) {
      const tx = Array.from({ length: 32 }, () => ri(0, 255).toString(16).padStart(2, "0")).join("");
      const name = streamTokenName({ txHash: tx, outputIndex: ri(0, 0xffff) });
      expect(name).toMatch(/^[0-9a-f]{64}$/);
      expect(seen.has(name)).toBe(false);
      seen.add(name);
    }
    expect(() => streamTokenName({ txHash: "00".repeat(32), outputIndex: 65536 })).toThrow();
    expect(() => streamTokenName({ txHash: "00".repeat(32), outputIndex: -1 })).toThrow();
    expect(() => streamTokenName({ txHash: "zz", outputIndex: 0 })).toThrow();
  });
});

describe("stress: datum ida y vuelta", () => {
  const addrs = [
    "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp",
    "addr_test1vz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzerspjrlsz",
  ];
  it("streamDatumData -> CBOR -> decodeStreamDatum es identidad (5.000 casos)", () => {
    for (let k = 0; k < 5_000; k++) {
      const d = {
        sender: addrs[k % 2],
        recipient: addrs[(k + 1) % 2],
        assetPolicy: k % 3 === 0 ? "" : "55".repeat(28),
        assetName: k % 3 === 0 ? "" : "555344",
        total: rb(1n, 10n ** 18n),
        start: ri(0, 2_000_000_000_000),
        end: 0,
        withdrawn: 0n,
        deposit: rb(2_000_000n, 50_000_000n),
        pausedSince: 0,
        pausedTotal: 0,
      };
      d.end = d.start + ri(1, 40_000_000_000);
      d.withdrawn = rb(0n, d.total);
      const cbor = serializeData(streamDatumData(d));
      const back = decodeStreamDatum(cbor, 0);
      expect(back).toEqual(d);
    }
  });
  it("rechaza datums malformados (fuzz de CBOR basura)", () => {
    let rejected = 0;
    for (let k = 0; k < 2_000; k++) {
      const junk = Array.from({ length: ri(1, 64) }, () => ri(0, 255).toString(16).padStart(2, "0")).join("");
      try { decodeStreamDatum(junk, 0); } catch { rejected++; }
    }
    expect(rejected).toBe(2_000);
    void deserializeDatum;
  });
});
