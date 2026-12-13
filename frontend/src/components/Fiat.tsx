import { formatFiat, type FiatRate } from "../lib/fiat";
import { useFiatRate } from "../lib/useFiatRate";

/**
 * Equivalente en moneda local de un monto en lovelace. Silencioso: si no hay
 * cotización no renderiza nada. Usa el hook internamente para no obligar al
 * padre a manejar la cotización.
 */
export function FiatLine({
  lovelace,
  className = "",
}: {
  lovelace: bigint;
  className?: string;
}) {
  const rate = useFiatRate();
  return <Fiat lovelace={lovelace} rate={rate} className={className} />;
}

export function Fiat({
  lovelace,
  rate,
  className = "",
}: {
  lovelace: bigint;
  rate: FiatRate | null;
  className?: string;
}) {
  const usd = formatFiat(lovelace, rate, "usd");
  const ars = formatFiat(lovelace, rate, "ars");
  if (!usd && !ars) return null;
  return (
    <span className={`muted ${className}`.trim()}>
      ≈ {usd ?? "—"} · {ars ?? "—"}
    </span>
  );
}
