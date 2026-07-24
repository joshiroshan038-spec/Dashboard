/* ============================================================
   LAYOUT — app shell and responsive grid
   ============================================================ */
* { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0;
  background: var(--bg-void);
  color: var(--text-hi);
  font-family: var(--font-body);
  font-size: var(--fs-base);
  -webkit-font-smoothing: antialiased;
  height: 100%;
}
body {
  background-image:
    radial-gradient(ellipse 900px 500px at 15% -10%, rgba(45,225,194,0.06), transparent 60%),
    radial-gradient(ellipse 700px 400px at 100% 0%, rgba(91,140,255,0.05), transparent 60%);
  background-attachment: fixed;
}

#app-shell {
  display: grid;
  grid-template-columns: 260px 1fr;
  grid-template-rows: 56px 1fr;
  grid-template-areas:
    "topbar topbar"
    "sidebar main";
  min-height: 100vh;
}

/* Top bar */
#topbar {
  grid-area: topbar;
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  padding: 0 var(--sp-5);
  border-bottom: 1px solid var(--line);
  background: rgba(16,21,31,0.85);
  backdrop-filter: blur(10px);
  position: sticky; top: 0; z-index: 40;
}
#topbar .brand {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: var(--fs-md);
  letter-spacing: 0.2px;
  display: flex; align-items: center; gap: var(--sp-2);
  white-space: nowrap;
}
#topbar .brand .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--signal); box-shadow: 0 0 10px var(--signal); }
#topbar .spacer { flex: 1; }

/* Sidebar */
#sidebar {
  grid-area: sidebar;
  border-right: 1px solid var(--line);
  padding: var(--sp-4);
  overflow-y: auto;
  display: flex; flex-direction: column; gap: var(--sp-5);
}
#sidebar section h4 {
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: var(--text-low);
  margin: 0 0 var(--sp-3) 0;
}

/* Main canvas */
#main {
  grid-area: main;
  padding: var(--sp-5);
  overflow-y: auto;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--sp-4);
  margin-bottom: var(--sp-5);
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--sp-4);
}
.chart-grid > .card.span-4 { grid-column: span 4; }
.chart-grid > .card.span-6 { grid-column: span 6; }
.chart-grid > .card.span-8 { grid-column: span 8; }
.chart-grid > .card.span-12 { grid-column: span 12; }

/* Responsive */
@media (max-width: 1100px) {
  .chart-grid > .card.span-4,
  .chart-grid > .card.span-6,
  .chart-grid > .card.span-8 { grid-column: span 12; }
}
@media (max-width: 880px) {
  #app-shell { grid-template-columns: 1fr; grid-template-areas: "topbar" "main"; }
  #sidebar { display: none; }
  #sidebar.open {
    display: flex; position: fixed; top: 56px; left: 0; bottom: 0; width: 82%;
    background: var(--bg-panel); z-index: 50; box-shadow: 20px 0 40px rgba(0,0,0,0.4);
  }
}

/* Scrollbars */
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--line); border-radius: 8px; }
::-webkit-scrollbar-thumb:hover { background: var(--signal-dim); }
