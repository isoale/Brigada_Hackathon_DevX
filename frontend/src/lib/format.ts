/** Pure display helpers shared by the static landing and the live island. */

export function formatAda(lovelace: bigint, decimals = 6): string {
  const negative = lovelace < 0n;
  const abs = negative ? -lovelace : lovelace;
  const whole = abs / 1_000_000n;
  const frac = (abs % 1_000_000n)
    .toString()
    .padStart(6, "0")
    .slice(0, decimals);
  return `${negative ? "-" : ""}${whole.toLocaleString("es-AR")}${decimals > 0 ? `,${frac}` : ""}`;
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
  if (now <= start) return 0n;
  if (now >= end) return total;
  return (total * BigInt(now - start)) / BigInt(end - start);
}
