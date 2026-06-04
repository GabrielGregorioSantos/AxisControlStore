import { Response } from "express";

type Cell = string | number | boolean | Date | null | undefined;

function escapeCell(v: Cell): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  const s = String(v);
  // Aspas, ponto-e-vírgula, quebra de linha → cerca com aspas e escapa aspas
  if (/[";\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export type CsvColumn<T> = {
  header: string;
  accessor: (row: T) => Cell;
};

export function buildCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const head = columns.map((c) => escapeCell(c.header)).join(";");
  const body = rows
    .map((row) => columns.map((c) => escapeCell(c.accessor(row))).join(";"))
    .join("\n");
  // BOM + cabeçalho + corpo (BOM ajuda Excel a abrir com UTF-8)
  return `﻿${head}\n${body}\n`;
}

export function sendCsv(
  res: Response,
  filename: string,
  rows: unknown[],
  columns: CsvColumn<unknown>[]
) {
  const csv = buildCsv(rows, columns);
  const safe = filename.replace(/[^a-zA-Z0-9-_]/g, "_");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${safe}.csv"`);
  res.send(csv);
}
