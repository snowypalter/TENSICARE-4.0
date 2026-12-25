/**
 * Sanitizes string values before writing into Excel cells to prevent Formula Injection (CSV/XLSX Injection).
 * Numeric values are preserved as numbers so spreadsheets keep numeric types.
 */
export function sanitizeExcelCell(value: string | number | boolean | null | undefined): string | number {
  if (value === null || value === undefined) {
    return '-';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : '-';
  }
  if (typeof value === 'boolean') {
    return value ? 'Ya' : 'Tidak';
  }
  const str = String(value);
  if (str.length === 0) {
    return '-';
  }
  const trimmedStart = str.replace(/^[\s\u00A0]+/, '');
  if (/^[=+\-@\t\r]/.test(trimmedStart) || /^[\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}
