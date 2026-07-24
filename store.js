/* ============================================================
   COMPONENTS
   ============================================================ */

/* Card */
.card {
  background: var(--bg-panel);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: var(--sp-4);
  transition: box-shadow var(--dur-base) var(--ease), border-color var(--dur-base) var(--ease);
}
.card:hover { border-color: var(--line-soft); box-shadow: 0 0 24px var(--signal-glow); }
.card h3 {
  font-family: var(--font-display);
  font-size: var(--fs-base);
  font-weight: 500;
  margin: 0 0 var(--sp-3) 0;
  color: var(--text-mid);
}

/* KPI card */
.kpi-card { display: flex; flex-direction: column; gap: var(--sp-1); }
.kpi-card .label { font-family: var(--font-mono); font-size: var(--fs-xs); color: var(--text-low); text-transform: uppercase; letter-spacing: 1px; }
.kpi-card .value { font-family: var(--font-display); font-size: var(--fs-kpi); font-weight: 600; color: var(--text-hi); font-variant-numeric: tabular-nums; }
.kpi-card .delta { font-size: var(--fs-sm); font-family: var(--font-mono); }
.kpi-card .delta.up { color: var(--success); }
.kpi-card .delta.down { color: var(--danger); }

/* Buttons */
.btn {
  font-family: var(--font-body);
  font-size: var(--fs-sm);
  font-weight: 500;
  padding: 8px 14px;
  border-radius: var(--r-sm);
  border: 1px solid var(--line);
  background: var(--bg-panel-raised);
  color: var(--text-hi);
  cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px;
  transition: all var(--dur-fast) var(--ease);
}
.btn:hover { border-color: var(--signal-dim); color: var(--signal); }
.btn.primary { background: var(--signal); color: #06110E; border-color: var(--signal); font-weight: 600; }
.btn.primary:hover { box-shadow: 0 0 18px var(--signal-glow); filter: brightness(1.08); }
.btn:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid var(--signal); outline-offset: 2px; }

/* Inputs */
input, select {
  font-family: var(--font-body);
  background: var(--bg-void);
  border: 1px solid var(--line);
  color: var(--text-hi);
  border-radius: var(--r-sm);
  padding: 7px 10px;
  font-size: var(--fs-sm);
}
input::placeholder { color: var(--text-low); }

/* Badge */
.badge {
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  padding: 2px 8px;
  border-radius: 20px;
  border: 1px solid var(--line);
  color: var(--text-mid);
  display: inline-block;
}
.badge.signal { color: var(--signal); border-color: var(--signal-dim); background: var(--signal-glow); }

/* Upload zone */
.upload-zone {
  border: 1.5px dashed var(--line);
  border-radius: var(--r-lg);
  padding: var(--sp-7) var(--sp-5);
  text-align: center;
  cursor: pointer;
  transition: all var(--dur-base) var(--ease);
}
.upload-zone:hover, .upload-zone.dragover {
  border-color: var(--signal);
  background: var(--signal-glow);
}
.upload-zone .icon { font-size: 2rem; margin-bottom: var(--sp-2); }
.upload-zone .hint { color: var(--text-low); font-size: var(--fs-xs); margin-top: var(--sp-2); font-family: var(--font-mono); }

/* Pulse bar (signature element) */
#pulse-bar {
  width: 160px; height: 24px;
  flex-shrink: 0;
}
#pulse-bar svg path { stroke: var(--signal); }

/* Data table */
table.data-table { width: 100%; border-collapse: collapse; font-size: var(--fs-sm); font-family: var(--font-mono); }
table.data-table th {
  text-align: left; color: var(--text-low); font-weight: 500; font-size: var(--fs-xs);
  text-transform: uppercase; letter-spacing: 0.6px; padding: 8px 10px; border-bottom: 1px solid var(--line);
  position: sticky; top: 0; background: var(--bg-panel);
}
table.data-table td { padding: 7px 10px; border-bottom: 1px solid var(--line-soft); color: var(--text-mid); white-space: nowrap; }
table.data-table tr:hover td { color: var(--text-hi); background: var(--bg-panel-raised); }

/* Skeleton loading */
.skeleton {
  background: linear-gradient(90deg, var(--bg-panel-raised) 25%, var(--line-soft) 37%, var(--bg-panel-raised) 63%);
  background-size: 400% 100%;
  animation: skeleton-shine 1.4s ease infinite;
  border-radius: var(--r-sm);
}
@keyframes skeleton-shine { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

/* Column-role chips (Module 1 output display) */
.role-chip {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-mono); font-size: var(--fs-xs);
  padding: 3px 9px; border-radius: 20px; border: 1px solid var(--line);
  color: var(--text-mid); margin: 3px 4px 3px 0;
}
.role-chip .dot { width: 6px; height: 6px; border-radius: 50%; }

.toast {
  position: fixed; bottom: 20px; right: 20px;
  background: var(--bg-panel-raised); border: 1px solid var(--line);
  border-left: 3px solid var(--signal);
  padding: 12px 16px; border-radius: var(--r-md);
  font-size: var(--fs-sm); max-width: 340px; z-index: 100;
  animation: toast-in var(--dur-slow) var(--ease);
}
.toast.error { border-left-color: var(--danger); }
@keyframes toast-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
