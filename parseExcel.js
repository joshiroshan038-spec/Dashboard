/**
 * filterBar.js
 * Auto-generates filter controls from whatever dimension/date columns were
 * detected — never manually configured. Applying a filter re-runs the
 * engines (kpi/chart/insight/forecast) on the filtered row subset only;
 * the AI profile itself (types/roles) never needs to be recomputed.
 */
export function buildFilters(columnProfile, rows) {
  const filterable = columnProfile.filter((c) => (c.group === 'dimension' || c.role === 'date') && c.distinctCount >= 2 && c.distinctCount <= 100);
  return filterable.map((c) => ({
    column: c.name,
    role: c.role,
    type: c.role === 'date' ? 'date-range' : 'multiselect',
    options: c.role === 'date' ? null : [...new Set(rows.map((r) => r[c.name]))].filter((v) => v !== null && v !== undefined && v !== '').sort(),
  }));
}

export function renderFilterPanel(filters, activeFilters, onChange) {
  const panel = document.getElementById('filter-panel');
  if (!filters.length) { panel.innerHTML = '<span style="color:var(--text-low); font-size:var(--fs-sm);">No filterable columns detected.</span>'; return; }

  panel.innerHTML = filters.map((f) => {
    if (f.type === 'date-range') {
      const active = activeFilters[f.column] || {};
      return `<div style="margin-bottom:12px;">
        <label style="display:block; font-size:var(--fs-xs); color:var(--text-mid); margin-bottom:4px;">${escapeHtml(f.column)}</label>
        <input type="date" data-filter="${escapeHtml(f.column)}" data-kind="from" value="${active.from || ''}" style="width:100%; margin-bottom:4px;">
        <input type="date" data-filter="${escapeHtml(f.column)}" data-kind="to" value="${active.to || ''}" style="width:100%;">
      </div>`;
    }
    const activeSet = new Set(activeFilters[f.column] || []);
    return `<div style="margin-bottom:12px;">
      <label style="display:block; font-size:var(--fs-xs); color:var(--text-mid); margin-bottom:4px;">${escapeHtml(f.column)}</label>
      <select data-filter="${escapeHtml(f.column)}" multiple size="${Math.min(4, f.options.length)}" style="width:100%;">
        ${f.options.map((o) => `<option value="${escapeHtml(o)}" ${activeSet.has(o) ? 'selected' : ''}>${escapeHtml(String(o))}</option>`).join('')}
      </select>
    </div>`;
  }).join('') + '<button class="btn" id="clear-filters-btn" style="width:100%;">Clear filters</button>';

  panel.querySelectorAll('select[data-filter]').forEach((el) => {
    el.addEventListener('change', () => {
      const values = [...el.selectedOptions].map((o) => o.value);
      onChange(el.dataset.filter, values.length ? values : null);
    });
  });
  panel.querySelectorAll('input[type="date"][data-filter]').forEach((el) => {
    el.addEventListener('change', () => {
      const col = el.dataset.filter;
      const from = panel.querySelector(`input[data-filter="${cssEscape(col)}"][data-kind="from"]`).value;
      const to = panel.querySelector(`input[data-filter="${cssEscape(col)}"][data-kind="to"]`).value;
      onChange(col, (from || to) ? { from, to } : null);
    });
  });
  document.getElementById('clear-filters-btn').addEventListener('click', () => onChange(null, null, true));
}

/** Applies the active filter set to raw rows. Returns the filtered subset. */
export function applyFilters(rows, activeFilters) {
  return rows.filter((row) => Object.entries(activeFilters).every(([col, val]) => {
    if (!val) return true;
    if (Array.isArray(val)) return val.includes(row[col]);
    if (val.from || val.to) {
      const d = new Date(row[col]);
      if (Number.isNaN(d.getTime())) return true;
      if (val.from && d < new Date(val.from)) return false;
      if (val.to && d > new Date(val.to)) return false;
      return true;
    }
    return true;
  }));
}

function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function cssEscape(s) { return String(s).replace(/["\\]/g, '\\$&'); }
