/**
 * Locale de formato activo. El idioma se decide por la ruta (`/app` o
 * `/en/app`), pero `formatAda`, `num`, `pct` y los helpers de fecha se llaman
 * desde decenas de lugares sin conocerlo: el provider lo fija antes de pintar
 * y estas funciones lo leen.
 */
import type { Lang } from "../i18n";

let current = "es-AR";

export const formatLocale = (): string => current;

export function setFormatLocale(lang: Lang): void {
  current = lang === "en" ? "en-US" : "es-AR";
}

/** Separador decimal del locale activo. */
export const decimalSeparator = (): string =>
  current === "en-US" ? "." : ",";

/** Separa miles con el formato del locale y usa un punto decimal para CSV. */
export function plainNumber(n: number, decimals = 2): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: false,
  });
}
