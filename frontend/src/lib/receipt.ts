import type { PassportMetrics } from "../../../off-chain/src/index.ts";
import { currentLang, translate } from "../i18n";
import { formatLocale } from "./locale";
import { formatAda } from "../lib/format";

/**
 * Recibo PDF del pasaporte de ingresos. `jspdf` se importa en caliente para no
 * sumar su peso al bundle inicial. Genera un PDF simple de una hoja, en el
 * idioma activo de la app.
 */

const ada = (lovelace: string) => `${formatAda(BigInt(lovelace), 2)} ADA`;
const day = (ms: number | null) =>
  ms === null ? "—" : new Date(ms).toLocaleDateString(formatLocale());

export async function downloadReceiptPdf(
  metrics: PassportMetrics,
  workerAddress: string,
  snapshotAt: number,
): Promise<void> {
  const lang = currentLang();
  const t = (text: string, vars?: Record<string, string | number>) =>
    translate(text, lang, vars);
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(t("Caudal · Recibo de ingresos"), 14, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    t("Emitido el {when}", {
      when: new Date(snapshotAt).toLocaleString(formatLocale()),
    }),
    14,
    28,
  );
  doc.text(t("Trabajador: {address}", { address: workerAddress }), 14, 34);

  const daysLabel = t(
    metrics.daysCovered === 1 ? "{n} día" : "{n} días",
    { n: metrics.daysCovered },
  );
  const rows: [string, string][] = [
    [t("Ganado en el período"), ada(metrics.earned)],
    [t("Ya cobrado"), ada(metrics.settled)],
    [t("Disponible para cobrar"), ada(metrics.claimable)],
    [t("Comprometido por las empresas"), ada(metrics.contracted)],
    [t("Promedio mensual"), ada(metrics.averageMonthly)],
    [
      t("Pagos"),
      `${metrics.streams} (${t("{n} activos", { n: metrics.activeStreams })}, ${t("{n} cerrados", { n: metrics.closedStreams })})`,
    ],
    [t("Empresas que le pagaron"), String(metrics.employers)],
    [
      t("Período"),
      `${day(metrics.firstPayment)} → ${day(metrics.lastPayment)} (${daysLabel})`,
    ],
  ];

  let y = 44;
  for (const [label, value] of rows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90);
    doc.text(label, 14, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0);
    doc.text(value, w - 14, y, { align: "right" });
    y += 9;
  }

  doc.setDrawColor(0);
  doc.line(14, y + 2, w - 14, y + 2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    t("Generado por Caudal. Las cifras son recalculables desde la cadena de Cardano."),
    14,
    y + 10,
  );

  doc.save(
    `caudal-recibo-${new Date(snapshotAt).toISOString().slice(0, 10)}.pdf`,
  );
}
