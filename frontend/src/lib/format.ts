/** Pure display helpers shared by the static landing and the live island. */
import { decimalSeparator, formatLocale } from "./locale.ts";

export function formatAda(lovelace: bigint, decimals = 6): string {
  const negative = lovelace < 0n;
  const abs = negative ? -lovelace : lovelace;
  const whole = abs / 1_000_000n;
  const frac = (abs % 1_000_000n)
    .toString()
    .padStart(6, "0")
    .slice(0, decimals);
  return `${negative ? "-" : ""}${whole.toLocaleString(formatLocale())}${decimals > 0 ? `${decimalSeparator()}${frac}` : ""}`;
}

export function shortAddr(address: string): string {
  return address.length > 24
    ? `${address.slice(0, 14)}…${address.slice(-8)}`
    : address;
}

/** Mirror of the contract's linear accrual (rounded down). */
export function accrued(
  total: bigint,
  start: number,
  end: number,
  now: number,
): bigint {
  return accruedPaused(total, start, end, 0, 0, now);
}

/** Pause-aware accrual: while paused the clock is frozen. */
export function accruedPaused(
  total: bigint,
  start: number,
  end: number,
  pausedTotal: number,
  pausedSince: number,
  now: number,
): bigint {
  const duration = end - start;
  if (duration <= 0) return now <= start ? 0n : total;
  const paused =
    pausedSince > 0
      ? pausedTotal + Math.max(0, now - pausedSince)
      : pausedTotal;
  const elapsed = now - start - paused;
  if (elapsed <= 0) return 0n;
  if (elapsed >= duration) return total;
  return (total * BigInt(elapsed)) / BigInt(duration);
}
