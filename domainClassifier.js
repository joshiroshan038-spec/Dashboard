/**
 * dashboardRenderer.js
 * The only module allowed to touch the DOM for the main dashboard canvas.
 * Consumes the pure data produced by kpiEngine/chartEngine/insightEngine/
 * forecastEngine and instantiates real Chart.js/ECharts charts. Chart.js
 * handles line/bar/donut/scatter; ECharts handles treemap/sunburst (chosen
 * per chart spec's `lib` field from chartEngine.js).
 */

const PALETTE = ['#2DE1C2', '#5B8CFF', '#F5A623', '#F5566B', '#B98CFF', '#6FE07C', '#FF8FB3', '#7FD4FF'];
const chartInstances = [];

export function renderDashboard({
  dataset, columnProfile, domain, kpis, charts, insights, forecast,
}) {
  destroyCharts();
  const root = document.getElementById('main-content');
  root.innerHTML = `
    ${domainBannerHtml(domain, dataset)}
    <div class="kpi-row" id="kpi-row"></div>
    ${insights.length ? insightsHtml(insights) : ''}
    <div class="chart-grid" id="chart-grid"></div>
    ${forecast ? forecastHtml(forecast) : ''}
  `;

  renderKPIs(kpis);
  renderCharts(charts);
}

function domainBannerHtml(domain, dataset) {
  return `<div class="card" style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
    <div>
      <div style="font-family:var(--font-mono); font-size:var(--fs-xs); color:var(--text-low); text-transform:uppercase; letter-spacing:1px;">Detected dashboard type</div>
      <div style="font-family:var(--font-display); font-size:var(--fs-lg); font-weight:600;">${escapeHtml(domain.type)} Dashboard <span class="badge signal">${Math.round(domain.confidence * 100)}% confidence</span></div>
    </div>
    <div style="font-family:var(--font-mono); font-size:var(--fs-xs); color:var(--text-low);">${escapeHtml(dataset.sourceFileMeta.name)} · ${dataset.rowCount.toLocaleString()} rows</div>
  </div>`;
}

function renderKPIs(kpis) {
  const row = document.getElementById('kpi-row');
  row.innerHTML = kpis.map((k) => `
    <div class="card kpi-card">
      <span class="label">${escapeHtml(k.label)}</span>
      <span class="value" data-countup data-target="${typeof k.value === 'number' ? k.value : 0}" data-format="${k.unit}">${k.unit === 'label' ? escapeHtml(k.formatted) : '0'}</span>
      ${k.sub ? `<span style="font-size:var(--fs-xs); color:var(--text-low); font-family:var(--font-mono);">${escapeHtml(k.sub)}</span>` : ''}
      ${k.delta !== undefined ? `<span class="delta ${k.delta >= 0 ? 'up' : 'down'}">${k.delta >= 0 ? '▲' : '▼'} ${Math.abs(k.delta).toFixed(1)}% ${escapeHtml(k.deltaLabel || '')}</span>` : ''}
      ${k.warn ? `<span class="badge" style="border-color:var(--danger); color:var(--danger); margin-top:4px;">Needs attention</span>` : ''}
    </div>
  `).join('');
  animateCountUps(kpis);
}

function animateCountUps(kpis) {
  document.querySelectorAll('[data-countup]').forEach((el, i) => {
    const kpi = kpis[i];
    if (!kpi || kpi.unit === 'label') { el.textContent = kpi ? kpi.formatted : el.textContent; return; }
    const target = parseFloat(el.dataset.target) || 0;
    const duration = 700;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - p) ** 3;
      const current = target * eased;
      el.textContent = formatByUnit(current, kpi.unit, p === 1 ? kpi.formatted : null);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

function formatByUnit(value, unit, finalFormatted) {
  if (finalFormatted) return finalFormatted;
  if (unit === 'percent') return `${value.toFixed(1)}%`;
  if (unit === 'currency') return abbreviateCurrency(value);
  return Math.round(value).toLocaleString();
}
function abbreviateCurrency(n) {
  const abs = Math.abs(n);
  if (abs >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${(n / 1e5).toFixed(2)}L`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}

function insightsHtml(insights) {
  const iconFor = { positive: '↑', negative: '↓', warning: '⚠', neutral: '•' };
  const colorFor = { positive: 'var(--success)', negative: 'var(--danger)', warning: 'var(--warn)', neutral: 'var(--text-mid)' };
  return `<div class="card" style="margin-bottom:16px;">
    <h3>AI Business Insights</h3>
    <div style="display:flex; flex-direction:column; gap:10px;">
      ${insights.map((i) => `
        <div style="display:flex; gap:10px; align-items:flex-start; font-size:var(--fs-sm);">
          <span style="color:${colorFor[i.type]}; font-weight:700;">${iconFor[i.type]}</span>
          <span style="color:var(--text-mid);">${escapeHtml(i.text)}</span>
        </div>`).join('')}
    </div>
  </div>`;
}

function forecastHtml(forecast) {
  return `<div class="card" style="margin-top:16px;">
    <h3>Forecast — next ${forecast.forecast.length} periods (${forecast.trend}, R² ${forecast.confidence})</h3>
    <div style="display:flex; gap:16px; flex-wrap:wrap; font-family:var(--font-mono); font-size:var(--fs-sm);">
      ${forecast.forecast.map((f) => `<div><div style="color:var(--text-low); font-size:var(--fs-xs);">${f.key}</div><div style="color:var(--signal); font-size:var(--fs-md); font-weight:600;">${abbreviateCurrency(f.value)}</div></div>`).join('')}
    </div>
    <div style="font-size:var(--fs-xs); color:var(--text-low); margin-top:8px;">Linear projection from ${forecast.history.length} months of history. Lower R² = less reliable — treat as directional, not exact.</div>
  </div>`;
}

function renderCharts(charts) {
  const grid = document.getElementById('chart-grid');
  grid.innerHTML = charts.map((c) => `
    <div class="card span-${c.span}">
      <h3>${escapeHtml(c.title)}</h3>
      <div style="height:260px;">
        ${c.lib === 'chartjs' ? `<canvas id="canvas_${c.id}"></canvas>` : `<div id="echart_${c.id}" style="width:100%; height:100%;"></div>`}
      </div>
    </div>
  `).join('');

  for (const c of charts) {
    if (c.lib === 'chartjs') renderChartJS(c); else renderECharts(c);
  }
}

function renderChartJS(spec) {
  const ctx = document.getElementById(`canvas_${spec.id}`);
  if (!ctx || typeof Chart === 'undefined') return;
  const commonOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: getVar('--text-mid'), font: { family: 'Inter' } } } },
    scales: {},
  };

  let config;
  if (spec.type === 'line') {
    config = {
      type: 'line',
      data: { labels: spec.data.labels, datasets: spec.data.series.map((s, i) => ({ label: s.name, data: s.values, borderColor: PALETTE[i], backgroundColor: hexAlpha(PALETTE[i], 0.12), fill: true, tension: 0.35 })) },
      options: { ...commonOptions, scales: axisScales() },
    };
  } else if (spec.type === 'donut') {
    config = { type: 'doughnut', data: { labels: spec.data.labels, datasets: [{ data: spec.data.values, backgroundColor: PALETTE, borderColor: getVar('--bg-panel'), borderWidth: 2 }] }, options: { ...commonOptions, cutout: '65%' } };
  } else if (spec.type === 'hbar') {
    config = { type: 'bar', data: { labels: spec.data.labels, datasets: [{ data: spec.data.values, backgroundColor: PALETTE[1] }] }, options: { ...commonOptions, indexAxis: 'y', scales: axisScales() } };
  } else if (spec.type === 'scatter') {
    config = { type: 'scatter', data: { datasets: [{ data: spec.data.points, backgroundColor: hexAlpha(PALETTE[0], 0.6) }] }, options: { ...commonOptions, scales: axisScales() } };
  }
  if (config) chartInstances.push(new Chart(ctx, config));
}

function renderECharts(spec) {
  const el = document.getElementById(`echart_${spec.id}`);
  if (!el || typeof echarts === 'undefined') return;
  const inst = echarts.init(el, null, { renderer: 'svg' });
  let option;
  if (spec.type === 'treemap') {
    option = { series: [{ type: 'treemap', data: spec.data.items, roam: false, breadcrumb: { show: false }, label: { color: '#0A0E14' }, colorMappingBy: 'value' }] };
  } else if (spec.type === 'sunburst') {
    option = { series: [{ type: 'sunburst', data: spec.data.items, radius: [0, '90%'], label: { color: getVar('--text-hi') } }] };
  }
  if (option) { inst.setOption(option); chartInstances.push(inst); }
}

function destroyCharts() {
  chartInstances.forEach((c) => { if (c.destroy) c.destroy(); else if (c.dispose) c.dispose(); });
  chartInstances.length = 0;
}

function axisScales() {
  return {
    x: { ticks: { color: getVar('--text-low'), font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: getVar('--line') } },
    y: { ticks: { color: getVar('--text-low'), font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: getVar('--line') } },
  };
}
function getVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'; }
function hexAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
