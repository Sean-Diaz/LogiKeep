// One CSV cell. Values that start with = + - @ could run as a formula in Excel,
// so a ' is put in front of them.
function cell(value) {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// columns: [{ key, header }]
export function toCSV(columns, rows) {
  const header = columns.map((c) => cell(c.header)).join(',');
  const lines = rows.map((r) => columns.map((c) => cell(r[c.key])).join(','));
  return [header, ...lines].join('\r\n');
}

export function downloadCSV(filename, text) {
  // The BOM makes Excel read accents and symbols correctly.
  const blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}