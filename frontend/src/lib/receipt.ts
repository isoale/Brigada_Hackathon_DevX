import type { PassportMetrics } from "../../../off-chain/src/index.ts";
import { formatAda } from "../lib/format";

/**
 * Recibo PDF del pasaporte de ingresos. `jspdf` se importa en caliente para no
 * sumar su peso al bundle inicial. Genera un PDF simple de una hoja.
 */

const ada = (lovelace: string) => `${formatAda(BigInt(lovelace), 2)} ADA`;
const day = (ms: number | null) =>
  ms === null ? "—" : new Date(ms).toLocaleDateString("es-AR");

export async function downloadReceiptPdf(
  metrics: PassportMetrics,
  workerAddress: string,
  snapshotAt: number,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Caudal · Recibo de ingresos", 14, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    `Emitido el ${new Date(snapshotAt).toLocaleString("es-AR")}`,
    14,
    28,
  );
  doc.text(`Trabajador: ${workerAddress}`, 14, 34);

  const rows: [string, string][] = [
    ["Ganado en el período", ada(metrics.earned)],
    ["Ya cobrado", ada(metrics.settled)],
    ["Disponible para cobrar", ada(metrics.claimable)],
    ["Comprometido por las empresas", ada(metrics.contracted)],
    ["Promedio mensual", ada(metrics.averageMonthly)],
    [
      "Pagos",
      `${metrics.streams} (${metrics.activeStreams} activos, ${metrics.closedStreams} cerrados)`,
    ],
    ["Empresas que le pagaron", String(metrics.employers)],
    [
      "Período",
      `${day(metrics.firstPayment)} → ${day(metrics.lastPayment)} (${metrics.daysCovered} días)`,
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
    "Generado por Caudal. Las cifras son recalculables desde la cadena de Cardano.",
    14,
    y + 10,
  );

  doc.save(
    `caudal-recibo-${new Date(snapshotAt).toISOString().slice(0, 10)}.pdf`,
  );
}
