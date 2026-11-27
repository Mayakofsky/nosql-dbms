// Визуализация характеристик выбранных СУБД на HTML5 Canvas

const METRICS = [
  { key: 'read', label: 'Чтение' },
  { key: 'write', label: 'Запись' },
  { key: 'scale', label: 'Масштаб' },
  { key: 'flexibility', label: 'Гибкость схемы' },
  { key: 'queries', label: 'Запросы' },
];

const SERIES_COLORS_LIGHT = ['#0f766e', '#d97706', '#0369a1', '#7c3aed'];
const SERIES_COLORS_DARK = ['#2dd4bf', '#fbbf24', '#38bdf8', '#c084fc'];

let lastSelected = [];
let resizeTimer = null;

function drawRoundedTopRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height);
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
}

export function renderCompareChart(selectedDbms) {
  lastSelected = selectedDbms || [];
  const canvas = document.getElementById('compare-canvas');
  const legendEl = document.getElementById('chart-legend');
  if (!canvas) return;

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const palette = isDark ? SERIES_COLORS_DARK : SERIES_COLORS_LIGHT;
  const textColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.35)';

  if (legendEl) {
    legendEl.innerHTML = lastSelected
      .map(
        (db, idx) => `
        <span class="chart-legend__item">
          <span class="chart-legend__dot" style="background-color: ${palette[idx % palette.length]}"></span>
          ${db.name}
        </span>`
      )
      .join('');
  }

  const dpr = window.devicePixelRatio || 1;
  const displayWidth = Math.max(canvas.clientWidth || 640, 520);
  const displayHeight = 310;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, displayWidth, displayHeight);

  if (lastSelected.length === 0) {
    ctx.fillStyle = textColor;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Выберите СУБД для построения диаграммы', displayWidth / 2, displayHeight / 2);
    return;
  }

  const pad = { top: 24, right: 20, bottom: 44, left: 42 };
  const plotW = displayWidth - pad.left - pad.right;
  const plotH = displayHeight - pad.top - pad.bottom;

  // Сетка значений 0..100
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let val = 0; val <= 100; val += 25) {
    const y = pad.top + plotH - (val / 100) * plotH;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.fillText(String(val), pad.left - 8, y);
  }

  const groupWidth = plotW / METRICS.length;
  const seriesCount = lastSelected.length;
  const barGap = 6;
  const maxBarsWidth = groupWidth * 0.72;
  const barWidth = Math.min(34, (maxBarsWidth - barGap * (seriesCount - 1)) / seriesCount);

  METRICS.forEach((metric, mIdx) => {
    const groupCenter = pad.left + groupWidth * mIdx + groupWidth / 2;
    const totalBarsW = barWidth * seriesCount + barGap * (seriesCount - 1);
    const startX = groupCenter - totalBarsW / 2;

    lastSelected.forEach((db, sIdx) => {
      const value = db.scores[metric.key] || 0;
      const barH = (value / 100) * plotH;
      const x = startX + sIdx * (barWidth + barGap);
      const y = pad.top + plotH - barH;

      ctx.fillStyle = palette[sIdx % palette.length];
      drawRoundedTopRect(ctx, x, y, barWidth, barH, 4);
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(value), x + barWidth / 2, y - 4);
    });

    ctx.fillStyle = textColor;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(metric.label, groupCenter, pad.top + plotH + 14);
  });
}

export function bindChartListeners() {
  window.addEventListener('themechange', () => renderCompareChart(lastSelected));
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderCompareChart(lastSelected), 100);
  });
}
