import { downloadBlob } from './file.util';

export type CsvCell = string | number;

export function escapeCell(cell: CsvCell): string {
  return `"${String(cell).replace(/"/g, '""')}"`;
}

export function buildCsv(headers: CsvCell[], rows: CsvCell[][]): string {
  const separator = ',';
  const lines = [
    headers.map(escapeCell).join(separator),
    ...rows.map(row => row.map(escapeCell).join(separator))
  ];
  return lines.join('\n');
}

export function downloadCsv(filename: string, headers: CsvCell[], rows: CsvCell[][]): void {
  const content = `\uFEFF${buildCsv(headers, rows)}`;
  downloadBlob(new Blob([content], { type: 'text/csv;charset=utf-8;' }), filename);
}