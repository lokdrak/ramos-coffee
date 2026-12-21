import { formatMoney } from '../services/whatsapp-service.js';

function escSvg(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(text, max = 21) {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

const CAT_COLORS = {
  'Café': '#082f2d',
  'Lácteos': '#2a6f68',
  'Pastelería': '#c48b47',
  'Empaques': '#7c8f8a',
  'Otros': '#d65a47'
};

export function renderMarginBarChart(economicsList) {
  const costed = (economicsList || [])
    .filter((e) => e.hasRecipe)
    .sort((a, b) => a.marginPct - b.marginPct)
    .slice(0, 12);

  if (!costed.length) {
    return `<p class="muted" style="font-size:0.84rem;text-align:center;padding:18px 0;">Costea al menos un producto para ver la gráfica de márgenes.</p>`;
  }

  const labelW = 148;
  const barMaxW = 246;
  const rowH = 30;
  const padTop = 28;
  const padBottom = 20;
  const width = 490;
  const height = padTop + costed.length * rowH + padBottom;
  const targetX = labelW + barMaxW * 0.6;

  const rowsSvg = costed
    .map((item, idx) => {
      const y = padTop + idx * rowH;
      const pctClamped = Math.max(0, Math.min(100, item.marginPct));
      const barW = Math.max(4, (pctClamped / 100) * barMaxW);
      const color =
        item.status === 'ok'
          ? '#166542'
          : item.status === 'warn'
            ? '#c48b47'
            : '#d65a47';

      return `
        <g>
          <text x="${labelW - 8}" y="${y + 15}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="600" fill="#16211f">${escSvg(truncate(item.name, 22))}</text>
          <rect x="${labelW}" y="${y + 3}" width="${barMaxW}" height="17" rx="5" fill="#ede8dd"/>
          <rect x="${labelW}" y="${y + 3}" width="${barW.toFixed(1)}" height="17" rx="5" fill="${color}"/>
          <text x="${labelW + barMaxW + 8}" y="${y + 15}" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="800" fill="${color}">${item.marginPct.toFixed(0)}%</text>
          <text x="${width - 6}" y="${y + 15}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="600" fill="#526460">${escSvg(formatMoney(item.profit))}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="costing-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gráfica de margen bruto por producto">
      <text x="${labelW}" y="14" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="700" fill="#6b7c78">0%</text>
      <text x="${targetX}" y="14" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="800" fill="#082f2d">Meta 60%</text>
      <text x="${labelW + barMaxW}" y="14" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="700" fill="#6b7c78">100%</text>
      <text x="${width - 6}" y="14" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="9" font-weight="700" fill="#6b7c78">Gan.</text>
      <line x1="${targetX}" y1="20" x2="${targetX}" y2="${height - 14}" stroke="#082f2d" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.65"/>
      ${rowsSvg}
    </svg>
    <div class="chart-legend">
      <span><i style="background:#166542"></i>Saludable (&ge;60%)</span>
      <span><i style="background:#c48b47"></i>Revisar (45–59%)</span>
      <span><i style="background:#d65a47"></i>Alerta (&lt;45%)</span>
    </div>
  `;
}

export function renderSpendByCategoryChart(spendSummary) {
  const breakdown = (spendSummary?.breakdown || []).filter((b) => b.amount > 0);
  if (!breakdown.length) {
    return `<p class="muted" style="font-size:0.84rem;text-align:center;padding:18px 0;">Aún no hay compras registradas.</p>`;
  }

  const maxAmount = Math.max(...breakdown.map((b) => b.amount), 1);
  const labelW = 92;
  const barMaxW = 248;
  const rowH = 34;
  const padTop = 10;
  const padBottom = 10;
  const width = 490;
  const height = padTop + breakdown.length * rowH + padBottom;

  const rowsSvg = breakdown
    .map((item, idx) => {
      const y = padTop + idx * rowH;
      const barW = Math.max(6, (item.amount / maxAmount) * barMaxW);
      const color = CAT_COLORS[item.category] || '#082f2d';
      return `
        <g>
          <text x="${labelW - 8}" y="${y + 18}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="700" fill="#16211f">${escSvg(item.category)}</text>
          <rect x="${labelW}" y="${y + 5}" width="${barMaxW}" height="19" rx="6" fill="#ede8dd"/>
          <rect x="${labelW}" y="${y + 5}" width="${barW.toFixed(1)}" height="19" rx="6" fill="${color}"/>
          <text x="${labelW + barMaxW + 10}" y="${y + 18}" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="800" fill="#082f2d">${escSvg(formatMoney(item.amount))}</text>
          <text x="${width - 6}" y="${y + 18}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="700" fill="#6b7c78">${item.pct.toFixed(0)}%</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="costing-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Distribución de compras por categoría">
      ${rowsSvg}
    </svg>
  `;
}
