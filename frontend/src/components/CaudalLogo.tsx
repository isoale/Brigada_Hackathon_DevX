/**
 * Imagotipo de Caudal: anillo abierto de progreso con núcleo de saldo.
 * El wordmark es texto real para conservar accesibilidad y nitidez.
 */
const RING_PATH = "M27.45 15A11.5 11.5 0 1 1 17 4.55";

export function CaudalLogo({
  variant = "full",
  tone = "color",
  className = "",
  markClassName,
  wordmarkClassName = "",
  title,
}: {
  variant?: "full" | "mark";
  tone?: "color" | "mono";
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  title?: string;
}) {
  const ring = tone === "mono" ? "currentColor" : "var(--accent)";
  const core = tone === "mono" ? "currentColor" : "var(--money)";
  const mark = (
    <svg
      viewBox="0 0 32 32"
      className={markClassName}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path
        d={RING_PATH}
        fill="none"
        stroke={ring}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3.1" fill={core} />
    </svg>
  );

  if (variant === "mark") return <span className={className}>{mark}</span>;

  return (
    <span className={`caudal-logo ${className}`.trim()}>
      {mark}
      <span className={wordmarkClassName}>Caudal</span>
    </span>
  );
}
