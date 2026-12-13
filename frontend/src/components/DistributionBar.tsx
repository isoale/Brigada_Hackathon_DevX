import { formatAda } from "../lib/format";

export type Segment = {
  label: string;
  value: bigint;
  color: string;
};

/**
 * Barra apilada con leyenda. Distribuye un total entre categorías (bloqueado,
 * disponible, pagado…). Pura CSS, sin dependencias.
 */
export function DistributionBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0n);
  if (total <= 0n) return null;
  const pct = (value: bigint) =>
    total === 0n ? 0 : Number((value * 10_000n) / total) / 100;

  return (
    <div style={{ margin: "4px 2px 18px" }}>
      <div
        style={{
          display: "flex",
          gap: 4,
          height: 14,
          borderRadius: 999,
          overflow: "hidden",
          background: "var(--surface-3)",
        }}
      >
        {segments.map(
          (s) =>
            s.value > 0n && (
              <div
                key={s.label}
                style={{ width: `${pct(s.value)}%`, background: s.color }}
                title={`${s.label}: ${formatAda(s.value, 2)} ADA`}
              />
            ),
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px 16px",
          marginTop: 8,
        }}
      >
        {segments.map((s) => (
          <span
            key={s.label}
            style={{
              fontSize: 12,
              color: "var(--muted)",
              display: "inline-flex",
              gap: 6,
              alignItems: "center",
            }}
          >
            <i
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: s.color,
                display: "inline-block",
              }}
            />
            {s.label}: {formatAda(s.value, 2)} ADA
          </span>
        ))}
      </div>
    </div>
  );
}
