/**
 * Native-asset helpers for the app: a readable name, the decimals to show and
 * parse amounts with, and conversions between what the user types and the
 * asset's base units (what the contract counts).
 */
import { currentLang, translate } from "../i18n.ts";
import { decimalSeparator, formatLocale } from "./locale.ts";

export type AssetId = { assetPolicy: string; assetName: string };

export const isAdaAsset = (d: AssetId) => d.assetPolicy === "" && d.assetName === "";

const DECIMALS_KEY = "caudal.tokenDecimals";

function decimalsMap(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(DECIMALS_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

/** Decimals to display: 6 for ADA, what the sender declared for a token, else 0 (base units). */
export function assetDecimals(d: AssetId): number {
  if (isAdaAsset(d)) return 6;
  const v = decimalsMap()[d.assetPolicy + d.assetName];
  return Number.isInteger(v) && v >= 0 && v <= 18 ? v : 0;
}

export function rememberDecimals(d: AssetId, decimals: number): void {
  if (isAdaAsset(d)) return;
  try {
    const all = decimalsMap();
    all[d.assetPolicy + d.assetName] = decimals;
    localStorage.setItem(DECIMALS_KEY, JSON.stringify(all));
  } catch {
    // storage unavailable: amounts fall back to base units
  }
}

/** The asset name as text when its bytes are printable UTF-8, else null. */
export function decodeAssetName(hex: string): string | null {
  if (hex === "" || hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) return null;
  try {
    const bytes = Uint8Array.from(hex.match(/../g)!, (b) => parseInt(b, 16));
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return /^[\p{L}\p{N} ._-]{1,32}$/u.test(text) ? text : null;
  } catch {
    return null;
  }
}

/** Short label after an amount: "ADA", the token's name, or "token a1b2c3…". */
export function assetLabel(d: AssetId): string {
  if (isAdaAsset(d)) return "ADA";
  return decodeAssetName(d.assetName) ?? `token ${(d.assetName || d.assetPolicy).slice(0, 6)}…`;
}

/** Full identification for a review screen: name plus the complete policy id. */
export function assetFullId(d: AssetId): string {
  if (isAdaAsset(d)) return "ADA";
  const lang = currentLang();
  const name = decodeAssetName(d.assetName);
  const raw = d.assetName
    ? translate(" · nombre hex {hex}", lang, { hex: d.assetName })
    : translate(" · sin nombre", lang);
  return `${name ?? translate("Token", lang)} · policy ${d.assetPolicy}${name ? "" : raw}`;
}

/** Base units → "1.234,56" with `decimals` places, showing at most `shown`. */
export function formatUnits(units: bigint, decimals: number, shown = 2): string {
  const negative = units < 0n;
  const abs = negative ? -units : units;
  const scale = 10n ** BigInt(decimals);
  const whole = abs / scale;
  const places = Math.min(shown, decimals);
  const frac =
    decimals > 0
      ? (abs % scale).toString().padStart(decimals, "0").slice(0, places)
      : "";
  return `${negative ? "-" : ""}${whole.toLocaleString(formatLocale())}${places > 0 ? `${decimalSeparator()}${frac}` : ""}`;
}

/** What the user typed ("12,5" or "12.5") → base units, or 0n if invalid. */
export function parseUnits(text: string, decimals: number): bigint {
  const t = text.trim().replace(",", ".");
  if (!/^\d+(\.\d*)?$/.test(t)) return 0n;
  const [w, f = ""] = t.split(".");
  if (f.length > decimals) return 0n;
  return BigInt(w) * 10n ** BigInt(decimals) + BigInt((f + "0".repeat(decimals)).slice(0, decimals) || "0");
}

/** A policy id is 28 bytes of hex; an asset name at most 32 bytes of hex. */
export function validAsset(policy: string, name: string): string | null {
  const lang = currentLang();
  if (!/^[0-9a-f]{56}$/i.test(policy))
    return translate("El Policy ID tiene que tener 56 caracteres hex.", lang);
  if (name.length % 2 !== 0 || name.length > 64 || /[^0-9a-f]/i.test(name))
    return translate(
      "El nombre del token tiene que estar en hex (hasta 64 caracteres).",
      lang,
    );
  return null;
}
