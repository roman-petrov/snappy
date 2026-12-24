/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-use-before-define, no-use-before-define, unicorn/filename-case */
import type { AnalyticsData } from "./scenarios";

import { buildChartData } from "./data";

const escapeHtml = (value: string) =>
  value
    .replaceAll(`&`, `&amp;`)
    .replaceAll(`<`, `&lt;`)
    .replaceAll(`>`, `&gt;`)
    .replaceAll(`"`, `&quot;`)
    .replaceAll(`'`, `&#39;`);

const formatNumber = (value: number, unit?: string) => {
  const formatted = new Intl.NumberFormat(`ru-RU`, { maximumFractionDigits: 1 }).format(value);

  return `${formatted}${unit === undefined ? `` : ` ${unit}`}`;
};

export const analyticsReportHtml = (data: AnalyticsData): string => {
  const raw = buildChartData(data.table, data.dimension, data.metric);
  const max = Math.max(...raw.chart.data.map(item => item.value), 1);
  const unit = raw.chart.unit ?? ``;

  const bars = raw.chart.data
    .map(
      item =>
        `<div class="bar-row"><span class="bar-label">${escapeHtml(item.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.max(2, Math.round((item.value / max) * 100))}%"></span></span><span class="bar-value">${escapeHtml(formatNumber(item.value, unit))}</span></div>`,
    )
    .join(``);

  const insights = data.insights.map(item => `<li>${escapeHtml(item)}</li>`).join(``);
  const table = coerceRows(data);

  const rows = table.rows
    .slice(0, 100)
    .map(row => `<tr>${row.map(cell => `<td>${escapeHtml(String(cell))}</td>`).join(``)}</tr>`)
    .join(``);

  const headers = table.columns.map(column => `<th>${escapeHtml(column)}</th>`).join(``);
  const badge = data.isSample ? `Демо-данные` : data.sourceLabel;
  const caveats = data.caveats.map(item => `<li>${escapeHtml(item)}</li>`).join(``);

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(data.title)}</title>
<style>
:root{color-scheme:light dark;font-family:Inter,"Segoe UI",Arial,sans-serif}
body{margin:0;background:#f4f5fb;color:#111827}
main{max-width:920px;margin:0 auto;padding:40px 24px 64px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:20px;padding:28px;box-shadow:0 18px 50px rgba(15,23,42,.08)}
.badge{display:inline-block;padding:4px 12px;border-radius:999px;background:#eef2ff;color:#4338ca;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
h1{margin:12px 0 8px;font-size:28px;line-height:1.15}
.summary{margin:0 0 22px;color:#4b5563;font-size:16px;line-height:1.5}
.bars{display:flex;flex-direction:column;gap:8px;margin:22px 0 26px}
.bar-row{display:grid;grid-template-columns:minmax(90px,160px) 1fr minmax(70px,auto);gap:10px;align-items:center;font-size:13px}
.bar-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#374151}
.bar-track{height:12px;overflow:hidden;background:#eef2ff;border-radius:999px}
.bar-fill{display:block;height:100%;background:linear-gradient(90deg,#6366f1,#0ea5e9);border-radius:999px}
.bar-value{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
h2{margin:24px 0 10px;font-size:17px}
ul{margin:0;padding-left:20px;line-height:1.55}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
th,td{padding:8px 10px;text-align:left;border-bottom:1px solid #e5e7eb}
th{color:#4b5563;font-weight:700;background:#f8fafc}
.caveats{margin-top:22px;color:#6b7280;font-size:12px}
footer{margin-top:18px;color:#9ca3af;font-size:12px;text-align:center}
@media print{body{background:#fff}.card{border:none;box-shadow:none}}
</style>
</head>
<body>
<main>
<section class="card">
<span class="badge">${escapeHtml(badge)}</span>
<h1>${escapeHtml(data.title)}</h1>
<p class="summary">${escapeHtml(data.summary)}</p>
<div class="bars">${bars}</div>
<h2>Главное</h2>
<ul>${insights}</ul>
<h2>Таблица — ${escapeHtml(data.metric)} по ${escapeHtml(data.dimension)}</h2>
<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>
<ul class="caveats">${caveats}</ul>
</section>
<footer>Собрано в Snappy Studio · значения пересчитаны из исходной таблицы</footer>
</main>
</body>
</html>`;
};

const coerceRows = (data: AnalyticsData) => {
  const rows = data.table.rows.slice(0, 100);

  return { columns: data.table.columns, rows };
};
