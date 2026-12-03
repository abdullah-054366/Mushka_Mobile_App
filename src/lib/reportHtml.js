// قالب HTML للتقرير. يُطبع عبر expo-print، فالخط والاتجاه من محرّك النظام.
const escape = (value) =>
  String(value ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

const cells = (values, tag = "td") =>
  values.map((value) => `<${tag}>${escape(value)}</${tag}>`).join("");

export function reportHtml({ title, subtitle, note, headers, rows, totals }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: -apple-system, "Segoe UI", Roboto, sans-serif; direction: rtl; color: #1e293b; }
  h1 { font-size: 17pt; margin: 0 0 2mm; text-align: center; }
  .sub { text-align: center; color: #64748b; font-size: 10pt; margin: 0 0 1mm; }
  .meta { text-align: center; color: #94a3b8; font-size: 8.5pt; margin: 0 0 6mm; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 2mm 2.5mm; text-align: right; }
  th { background: #f1f5f9; font-weight: bold; }
  td:not(:first-child), th:not(:first-child) { text-align: center; }
  tr.total td { background: #f8fafc; font-weight: bold; }
  tr { page-break-inside: avoid; }
  thead { display: table-header-group; }
  .note { margin-top: 5mm; text-align: center; color: #94a3b8; font-size: 8pt; }
</style></head>
<body>
  <h1>${escape(title)}</h1>
  <p class="sub">${escape(subtitle)}</p>
  ${note ? `<p class="meta">${escape(note)}</p>` : ""}
  <table>
    <thead><tr>${cells(headers, "th")}</tr></thead>
    <tbody>
      ${rows.map((row) => `<tr>${cells(row)}</tr>`).join("")}
      ${totals ? `<tr class="total">${cells(totals)}</tr>` : ""}
    </tbody>
  </table>
  <p class="note">نسبة الحضور محسوبة على أيام انعقاد الحلقة فعلاً، لا على أيام التقويم.</p>
</body></html>`;
}
