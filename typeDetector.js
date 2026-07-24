import { store } from './store.js';
import { ingestFile } from './ingestion/ingestionRouter.js';
import { detectColumnTypes } from './ai-engine/typeDetector.js';
import { detectColumnRoles, buildColumnProfile } from './ai-engine/roleDetector.js';
import { detectRelationships } from './ai-engine/relationshipDetector.js';
import { classifyDomain } from './ai-engine/domainClassifier.js';
import { generateKPIs } from './ai-engine/kpiEngine.js';
import { generateCharts } from './ai-engine/chartEngine.js';
import { generateInsights } from './ai-engine/insightEngine.js';
import { generateForecast } from './ai-engine/forecastEngine.js';
import { renderDashboard } from './ui/dashboardRenderer.js';
import { buildFilters, renderFilterPanel, applyFilters } from './ui/filterBar.js';
import { buildIndex } from './ui/searchEngine.js';
import { exportAsPNG, exportAsPDF, exportAsCSV, exportAsExcel } from './ui/exportManager.js';
import { initTheme, applyTheme } from './ui/themeManager.js';
import { applyPermissionGates, can } from './auth/permissionModel.js';

/* ---------- Pulse bar (signature element) ---------- */
const pulseEl = document.getElementById('pulse-bar');
let pulseState = 'idle';
function drawPulse() {
  const w = 160, h = 24, points = 40;
  const t = Date.now() / (pulseState === 'processing' ? 120 : 700);
  const amp = pulseState === 'processing' ? 9 : 3;
  let d = `M0 ${h / 2}`;
  for (let i = 1; i <= points; i++) {
    const x = (w / points) * i;
    const y = h / 2 + Math.sin(t + i * (pulseState === 'processing' ? 1.1 : 0.5)) * amp * Math.sin(i / points * Math.PI);
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  pulseEl.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path d="${d}" fill="none" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  requestAnimationFrame(drawPulse);
}
requestAnimationFrame(drawPulse);

/* ---------- Toasts ---------- */
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast${type === 'error' ? ' error' : ''}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

/* ---------- App state (session-level, on top of store.js persistence) ---------- */
// TRACK_B_TODO: replace with the real authenticated role from the backend
// (see backend/middleware/auth.js + docs/DEPLOYMENT_GUIDE.md). Until then,
// every visitor to this static build is treated as 'creator' — fine for
// local development, NOT fine to deploy publicly as-is.
let currentRole = 'creator';
let activeFilters = {};
let currentView = 'dashboard'; // 'dashboard' | 'raw'

/* ---------- Upload wiring (event delegation — #main-content is re-rendered often) ---------- */
const fileInput = document.getElementById('file-input');
const mainEl = document.getElementById('main');

mainEl.addEventListener('click', (e) => { if (e.target.closest('#upload-zone')) fileInput.click(); });
mainEl.addEventListener('dragover', (e) => { const z = e.target.closest('#upload-zone'); if (z) { e.preventDefault(); z.classList.add('dragover'); } });
mainEl.addEventListener('dragleave', (e) => { const z = e.target.closest('#upload-zone'); if (z) z.classList.remove('dragover'); });
mainEl.addEventListener('drop', (e) => {
  const zone = e.target.closest('#upload-zone');
  if (!zone) return;
  e.preventDefault(); zone.classList.remove('dragover');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

document.getElementById('upload-btn').addEventListener('click', () => {
  if (!can(currentRole, 'upload')) { toast('Viewers cannot upload data.', 'error'); return; }
  fileInput.click();
});

/* ---------- File handling -> full pipeline ---------- */
async function handleFile(file) {
  if (!can(currentRole, 'upload')) { toast('Viewers cannot upload data.', 'error'); return; }
  pulseState = 'processing';
  document.getElementById('main-content').innerHTML = renderSkeleton();
  try {
    const t0 = performance.now();
    const dataset = await ingestFile(file);
    const typeProfile = detectColumnTypes(dataset.columns, dataset.rows);
    const roleProfile = detectColumnRoles(typeProfile);
    const columnProfile = buildColumnProfile(dataset.columns, typeProfile, roleProfile);
    const relationships = detectRelationships(columnProfile, dataset.rows);
    const domain = classifyDomain(columnProfile);
    const elapsed = (performance.now() - t0).toFixed(0);

    activeFilters = {};
    store.patch({ dataset, profile: { columns: columnProfile, relationships }, domain });

    buildIndex(dataset.rows.length > 5000 ? dataset.rows : []); // only index large datasets; small ones scan fine
    runPipelineAndRender();

    document.getElementById('domain-panel').innerHTML =
      `<div style="color:var(--text-hi); font-weight:600;">${escapeHtml(domain.type)}</div>
       <div style="color:var(--text-low); font-size:var(--fs-xs);">${Math.round(domain.confidence * 100)}% confidence</div>`;

    const filters = buildFilters(columnProfile, dataset.rows);
    renderFilterPanel(filters, activeFilters, onFilterChange);

    toast(`Analyzed ${dataset.rowCount.toLocaleString()} rows × ${dataset.columns.length} columns in ${elapsed}ms — detected a ${domain.type} dashboard.`);
  } catch (err) {
    console.error(err);
    toast(err.message || 'Failed to process file.', 'error');
    document.getElementById('main-content').innerHTML = renderUploadPrompt();
  } finally {
    pulseState = 'idle';
  }
}

/** Re-runs KPI/chart/insight/forecast engines on the (possibly filtered) row set and re-renders. */
function runPipelineAndRender() {
  const { dataset, profile, domain } = store.state;
  if (!dataset) return;
  const rows = applyFilters(dataset.rows, activeFilters);
  const columnProfile = profile.columns;

  if (currentView === 'raw') { renderRawDataView(rows, columnProfile); return; }

  const kpis = generateKPIs(columnProfile, rows);
  const charts = generateCharts(columnProfile, rows, profile.relationships);
  const insights = generateInsights(columnProfile, rows);
  const forecast = generateForecast(columnProfile, rows);

  store.patch({ kpis, charts, insights, forecasts: forecast ? [forecast] : [] });
  renderDashboard({
    dataset: { ...dataset, rowCount: rows.length }, columnProfile, domain, kpis, charts, insights, forecast,
  });
  injectToolbar(rows, columnProfile);
}

function onFilterChange(column, value, clearAll) {
  if (clearAll) activeFilters = {};
  else if (value === null) delete activeFilters[column];
  else activeFilters[column] = value;
  runPipelineAndRender();
}

/* ---------- Toolbar (export + view switch), injected into the dashboard's top card ---------- */
function injectToolbar(rows, columnProfile) {
  const root = document.getElementById('main-content');
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex; gap:8px; justify-content:flex-end; margin-bottom:12px; flex-wrap:wrap;';
  bar.innerHTML = `
    <button class="btn" id="view-raw-btn">View raw data</button>
    <button class="btn" id="export-png-btn" data-requires-permission="export_raw">Export PNG</button>
    <button class="btn" id="export-pdf-btn" data-requires-permission="export_raw">Export PDF</button>
    <button class="btn" id="export-csv-btn" data-requires-permission="export_raw">Export CSV</button>
    <button class="btn" id="export-xlsx-btn" data-requires-permission="export_raw">Export Excel</button>
  `;
  root.prepend(bar);
  document.getElementById('view-raw-btn').addEventListener('click', () => { currentView = 'raw'; runPipelineAndRender(); });
  document.getElementById('export-png-btn').addEventListener('click', () => exportAsPNG().catch(() => toast('PNG export failed.', 'error')));
  document.getElementById('export-pdf-btn').addEventListener('click', () => exportAsPDF().catch(() => toast('PDF export failed.', 'error')));
  document.getElementById('export-csv-btn').addEventListener('click', () => exportAsCSV(rows, 'dashboard-data.csv'));
  document.getElementById('export-xlsx-btn').addEventListener('click', () => exportAsExcel(rows, 'dashboard-data.xlsx'));
  applyPermissionGates(currentRole);
}

function renderRawDataView(rows, columnProfile) {
  const root = document.getElementById('main-content');
  const cols = columnProfile.map((c) => c.name);
  const preview = rows.slice(0, 500);
  root.innerHTML = `
    <div style="display:flex; gap:8px; justify-content:flex-end; margin-bottom:12px;">
      <button class="btn" id="view-dash-btn">Back to dashboard</button>
      <button class="btn" id="export-csv-btn2" data-requires-permission="export_raw">Export CSV</button>
    </div>
    <div class="card">
      <h3>Raw data (${rows.length.toLocaleString()} rows${rows.length > 500 ? ', showing first 500' : ''})</h3>
      <div style="overflow:auto; max-height:70vh;">
        <table class="data-table">
          <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
          <tbody>${preview.map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </div>`;
  document.getElementById('view-dash-btn').addEventListener('click', () => { currentView = 'dashboard'; runPipelineAndRender(); });
  document.getElementById('export-csv-btn2').addEventListener('click', () => exportAsCSV(rows, 'dashboard-data.csv'));
  applyPermissionGates(currentRole);
}

/* ---------- Global search ---------- */
document.getElementById('global-search').addEventListener('input', (e) => {
  const { dataset, profile } = store.state;
  if (!dataset) return;
  const query = e.target.value.trim();
  if (!query) { runPipelineAndRender(); return; }
  import('./ui/searchEngine.js').then(({ search }) => {
    const results = search(applyFilters(dataset.rows, activeFilters), query);
    if (currentView === 'raw') renderRawDataView(results, profile.columns);
    else {
      const { domain } = store.state;
      const kpis = generateKPIs(profile.columns, results);
      const charts = generateCharts(profile.columns, results, profile.relationships);
      const insights = generateInsights(profile.columns, results);
      renderDashboard({ dataset: { ...dataset, rowCount: results.length }, columnProfile: profile.columns, domain, kpis, charts, insights, forecast: null });
      injectToolbar(results, profile.columns);
    }
  });
});

/* ---------- Rendering: empty state + skeleton ---------- */
function renderUploadPrompt() {
  return `<div class="card" id="upload-card">
    <div class="upload-zone" id="upload-zone">
      <div class="icon">▲</div>
      <div style="font-family:var(--font-display); font-size:var(--fs-md);">Drop a data file, or click to browse</div>
      <div class="hint">CSV · XLSX · XLS · JSON · XML — the AI engine detects everything automatically</div>
    </div>
  </div>`;
}
function renderSkeleton() {
  return `<div class="card"><div class="skeleton" style="height:20px;width:220px;margin-bottom:14px;"></div>
    ${Array.from({ length: 5 }).map(() => '<div class="skeleton" style="height:14px;margin-bottom:10px;"></div>').join('')}
  </div>`;
}
function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ---------- Self-test harness (kept from Module 1, still valid) ---------- */
export async function runSelfTest() {
  const csv = `Order ID,Order Date,Region,Customer,Product,Category,Quantity,Unit Price,Revenue,Discount %,Status
ORD-1001,2024-01-05,North,Acme Corp,Widget A,Hardware,12,$25.00,$300.00,5%,Delivered
ORD-1002,2024-01-06,South,Globex,Widget B,Hardware,4,$40.00,$160.00,0%,Pending
ORD-1003,2024-02-11,East,Initech,Gadget X,Electronics,8,$99.99,$799.92,10%,Delivered`;
  const file = new File([csv], 'self-test.csv', { type: 'text/csv' });
  const dataset = await ingestFile(file);
  const typeProfile = detectColumnTypes(dataset.columns, dataset.rows);
  const roleProfile = detectColumnRoles(typeProfile);
  const profile = buildColumnProfile(dataset.columns, typeProfile, roleProfile);
  const assertions = [
    ['Order Date -> role date', profile.find((c) => c.name === 'Order Date').role === 'date'],
    ['Revenue -> role revenue', profile.find((c) => c.name === 'Revenue').role === 'revenue'],
    ['Region -> dimension', profile.find((c) => c.name === 'Region').group === 'dimension'],
  ];
  const failed = assertions.filter(([, pass]) => !pass);
  console.log(`Self-test: ${assertions.length - failed.length}/${assertions.length} passed`, failed);
  return failed.length === 0;
}

/* ---------- Theme toggle ---------- */
document.getElementById('theme-toggle-btn').addEventListener('click', () => {
  const current = document.body.dataset.theme || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* ---------- Sidebar view nav ---------- */
document.getElementById('nav-dashboard-btn').addEventListener('click', () => { currentView = 'dashboard'; runPipelineAndRender(); });
document.getElementById('nav-raw-btn').addEventListener('click', () => { currentView = 'raw'; runPipelineAndRender(); });

/* ---------- Boot ---------- */
document.getElementById('main-content').innerHTML = renderUploadPrompt();
initTheme();
if (location.search.includes('selftest')) runSelfTest();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
