/**
 * Escape and export an array of objects as a downloadable CSV file.
 */
export function exportToCsv(filename, rows, columns = null) {
  if (!rows || rows.length === 0) return false;

  const cols =
    columns ||
    Object.keys(rows[0]).map((key) => ({
      key,
      label: key,
    }));

  const escapeCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/"/g, '""');
    return /[",\n\r]/.test(str) ? `"${str}"` : str;
  };

  const header = cols.map((c) => escapeCell(c.label)).join(',');
  const body = rows
    .map((row) =>
      cols
        .map((c) => {
          const raw = typeof c.accessor === 'function' ? c.accessor(row) : row[c.key];
          return escapeCell(raw);
        })
        .join(',')
    )
    .join('\r\n');

  const csvContent = `\uFEFF${header}\r\n${body}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
