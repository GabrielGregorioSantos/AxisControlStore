import PDFDocument from "pdfkit";
import { Response } from "express";

export type PdfColumn<T> = {
  header: string;
  accessor: (row: T) => string;
  width?: number; // largura em pontos
  align?: "left" | "right" | "center";
};

export type PdfReportOptions<T> = {
  title: string;
  subtitle?: string;
  tenantName?: string;
  period?: string;
  columns: PdfColumn<T>[];
  rows: T[];
  summaryRows?: Array<{ label: string; value: string }>;
};

const PRIMARY = "#0ea5e9";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";

export function streamPdfReport<T>(
  res: Response,
  filename: string,
  options: PdfReportOptions<T>
) {
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margins: { top: 40, bottom: 50, left: 40, right: 40 },
  });

  const safe = filename.replace(/[^a-zA-Z0-9-_]/g, "_");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safe}.pdf"`);
  doc.pipe(res);

  // Header
  doc
    .fillColor(PRIMARY)
    .fontSize(18)
    .text("AxisControl", { continued: true })
    .fillColor(MUTED)
    .fontSize(10)
    .text(" · by GregEstoque");

  doc.moveDown(0.3);
  doc
    .fillColor("#111827")
    .fontSize(15)
    .text(options.title);

  if (options.subtitle) {
    doc.fillColor(MUTED).fontSize(9).text(options.subtitle);
  }

  const meta: string[] = [];
  if (options.tenantName) meta.push(`Empresa: ${options.tenantName}`);
  if (options.period) meta.push(`Período: ${options.period}`);
  meta.push(`Gerado em: ${new Date().toLocaleString("pt-BR")}`);
  doc.fillColor(MUTED).fontSize(8).text(meta.join("  ·  "));

  doc.moveDown(0.8);

  // Tabela
  const startY = doc.y;
  const totalWidth =
    doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // Resolve widths
  const fixedWidth = options.columns.reduce(
    (s, c) => s + (c.width ?? 0),
    0
  );
  const flexCount = options.columns.filter((c) => !c.width).length;
  const flexWidth = flexCount > 0 ? (totalWidth - fixedWidth) / flexCount : 0;

  function colWidth(col: PdfColumn<T>): number {
    return col.width ?? flexWidth;
  }

  // Header row
  let x = doc.page.margins.left;
  const headerY = startY;
  doc
    .rect(doc.page.margins.left, headerY - 2, totalWidth, 20)
    .fill(PRIMARY);
  options.columns.forEach((col) => {
    const w = colWidth(col);
    doc
      .fillColor("white")
      .fontSize(9)
      .font("Helvetica-Bold")
      .text(col.header, x + 6, headerY + 4, {
        width: w - 12,
        align: col.align ?? "left",
      });
    x += w;
  });

  doc.y = headerY + 22;
  doc.font("Helvetica").fontSize(8.5).fillColor("#1f2937");

  // Body
  options.rows.forEach((row, i) => {
    // Quebra de página se necessário
    if (doc.y > doc.page.height - doc.page.margins.bottom - 30) {
      doc.addPage();
      doc.y = doc.page.margins.top;
    }

    const rowY = doc.y;
    // Alternância de cor
    if (i % 2 === 0) {
      doc
        .rect(doc.page.margins.left, rowY - 2, totalWidth, 18)
        .fill("#f9fafb")
        .fillColor("#1f2937");
    }

    x = doc.page.margins.left;
    options.columns.forEach((col) => {
      const w = colWidth(col);
      const text = String(col.accessor(row) ?? "");
      doc.fillColor("#1f2937").text(text, x + 6, rowY + 2, {
        width: w - 12,
        align: col.align ?? "left",
        ellipsis: true,
      });
      x += w;
    });

    doc.y = rowY + 18;
    doc
      .strokeColor(BORDER)
      .lineWidth(0.5)
      .moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.margins.left + totalWidth, doc.y)
      .stroke();
  });

  // Summary
  if (options.summaryRows && options.summaryRows.length > 0) {
    doc.moveDown(1.2);
    if (doc.y > doc.page.height - doc.page.margins.bottom - 80) {
      doc.addPage();
    }
    const sumY = doc.y;
    doc
      .rect(doc.page.margins.left, sumY - 4, totalWidth, options.summaryRows.length * 18 + 12)
      .fill("#f0f9ff");

    doc
      .fillColor(PRIMARY)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("Resumo", doc.page.margins.left + 10, sumY);

    doc.font("Helvetica").fontSize(10).fillColor("#1f2937");
    options.summaryRows.forEach((s, idx) => {
      const y = sumY + 18 + idx * 16;
      doc.text(s.label, doc.page.margins.left + 10, y, { width: 200 });
      doc.text(s.value, doc.page.margins.left + 220, y, {
        width: 200,
        align: "left",
      });
    });
  }

  // Rodapé
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        `AxisControl by GregEstoque  ·  Página ${i + 1} de ${pages.count}`,
        doc.page.margins.left,
        doc.page.height - 30,
        { align: "center", width: totalWidth }
      );
  }

  doc.end();
}
