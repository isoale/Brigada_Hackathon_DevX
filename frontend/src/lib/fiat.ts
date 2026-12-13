/**
 * Precio de ADA en moneda local, con caché corta y degradado silencioso.
 * No bloquea la app: si el proveedor falla, simplemente no se muestra.
 */
import { formatLocale } from "./locale.ts";

export type FiatRate = {
  usd: number;
  ars: number;
};

const KEY = "caudal.fiat";
const TTL_MS = 5 * 60_000;
const ADA_DECIMALS = 1_000_000n;

type Cached = { at: number; usd: number; ars: number };

function readCache(): Cached | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached;
    if (!parsed.at || parsed.at < Date.now() - TTL_MS) return null;
    if (
      typeof parsed.usd !== "number" ||
      typeof parsed.ars !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(rate: Cached): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(rate));
  } catch {
    // storage bloqueado: solo se pierde la caché
  }
}

/** Devuelve la cotización, o `null` si no se pudo obtener. */
export async function fetchFiatRate(): Promise<FiatRate | null> {
  const cached = readCache();
  if (cached) return { usd: cached.usd, ars: cached.ars };

  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=cardano&vs_currencies=usd,ars",
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      cardano?: { usd?: number; ars?: number };
    };
    const usd = data.cardano?.usd;
    const ars = data.cardano?.ars;
    if (typeof usd !== "number" || typeof ars !== "number") return null;
    writeCache({ at: Date.now(), usd, ars });
    return { usd, ars };
  } catch {
    return null;
  }
}

export function adaFromLovelace(lovelace: bigint): number {
  return Number(lovelace) / Number(ADA_DECIMALS);
}

/** Monto fiat formateado, o `null` si no hay dato. */
export function formatFiat(
  lovelace: bigint,
  rate: FiatRate | null,
  currency: "usd" | "ars",
): string | null {
  if (!rate) return null;
  const value = adaFromLovelace(lovelace) * rate[currency];
  if (!Number.isFinite(value)) return null;
  // El locale activo decide los separadores; el código de moneda evita que
  // USD y ARS salgan ambos como "$" (en la app EN era "$8.34 · $ 13.610,30").
  try {
    const amount = new Intl.NumberFormat(formatLocale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return `${currency === "usd" ? "US$" : "ARS"} ${amount}`;
  } catch {
    return null;
  }
}
