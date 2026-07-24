# AI Analytics Dashboard Builder Pro — Project Memory

Read this file first in every new response before writing code. It is the single
source of truth for what exists, what's next, and the architectural decisions
already made — so nothing is re-explained or rebuilt inconsistently.

---

## 0. Scope reality check (agreed with user)

Full request included items that require live infrastructure this session can't
host/ship (Node/Express/JWT/SQLite backend, Firebase, Google OAuth, signed Android
APK). Plan:

- **Track A — Client-side PWA (building now, this is the real deliverable):**
  ingestion, AI type/role detection, KPI engine, chart engine, insights engine,
  forecasting, filters, search, export, theming, offline support. Fully working
  with real uploaded data, no placeholders.
- **Track B — Backend/Auth/APK (scaffold + instructions, not a hosted service):**
  Express+JWT+SQLite starter, Firebase wiring guide, Capacitor APK build guide.
  Delivered as a documented, runnable scaffold once Track A is stable.

## 1. Design system (locked — reuse exactly, don't reinvent per module)

**Aesthetic**: "Control Room" — enterprise data-ops console, not a generic AI-cream
template. Dark base with a bioluminescent signal color for live data.

- Color tokens:
  - `--bg-void: #0A0E14` (base canvas)
  - `--bg-panel: #10151F` (card/panel surface)
  - `--bg-panel-raised: #161C29` (elevated surface / modals)
  - `--line: #232B3B` (hairline borders)
  - `--signal: #2DE1C2` (primary accent — teal/cyan "pulse")
  - `--signal-dim: #1B8F7C`
  - `--warn: #F5A623`
  - `--danger: #F5566B`
  - `--text-hi: #ECEFF4`
  - `--text-mid: #9AA5B8`
  - `--text-low: #5C6579`
  - Chart categorical palette (colorblind-safe, 8-step): `#2DE1C2 #5B8CFF #F5A623
    #F5566B #B98CFF #6FE07C #FF8FB3 #7FD4FF`
- Typography:
  - Display/UI: `Space Grotesk` (headings, KPI numbers, nav)
  - Body: `Inter` (paragraphs, insight text, table cells)
  - Data/mono: `JetBrains Mono` (raw values, timestamps, code, IDs)
  - Loaded via Google Fonts CDN in index.html
- Signature element: **the Pulse Bar** — a thin animated horizontal waveform
  threaded along the top nav that visually "breathes" based on real data-refresh
  activity (idle = slow sine drift, processing = fast spike). Reused as the
  loading indicator everywhere instead of generic spinners.
- Layout: 12-col responsive grid, collapsible left rail (nav + filters), sticky
  top bar (search + upload + user), main canvas = auto-arranged KPI row + chart
  grid. Cards have 1px hairline border, no heavy shadows (glow instead: subtle
  `box-shadow: 0 0 24px rgba(45,225,194,0.06)` on hover/active only).
- Motion: respects `prefers-reduced-motion`. Count-up KPIs, 200–320ms panel
  transitions, no scroll-jacking, no decorative particle effects.

## 2. Tech stack (locked)

- Vanilla JS (ES modules), no framework — keeps it a single static PWA, easy to
  wrap in Capacitor later, no build step required to run.
- Chart.js (primary) + Apache ECharts (for heatmap/sankey/sunburst/treemap/gauge
  types Chart.js doesn't do well) — both via CDN, loaded lazily per chart type.
- PapaParse (CSV), SheetJS/xlsx (Excel), native DOMParser (XML), native JSON.
- AG Grid Community (raw data table view) — lazy-loaded.
- IndexedDB (via small wrapper `js/store.js`) for offline dataset persistence.
- Service worker + manifest.json for installability (PWA → later Capacitor → APK).
- No transpile step: modern ES modules loaded directly via `<script type="module">`.

## 3. File/module map (update status as built)

```
ai-dashboard-builder/
  index.html                  [DONE] shell, CDN links, layout skeleton
  manifest.json                [DONE] PWA manifest
  sw.js                         [DONE] offline caching
  css/
    tokens.css                 [DONE] design tokens from section 1
    layout.css                 [DONE] grid/shell/nav/cards
    components.css              [DONE] buttons, inputs, badges, tables
    charts.css                  [PENDING] chart container chrome
  js/
    app.js                      [DONE] boot sequence, module wiring
    store.js                    [DONE] IndexedDB wrapper + app state
    ingestion/
      parseCSV.js               [DONE]
      parseExcel.js              [DONE]
      parseJSON.js                [DONE]
      parseXML.js                  [DONE]
      ingestionRouter.js            [DONE] file-type sniff -> correct parser
    ai-engine/
      typeDetector.js             [DONE]
      roleDetector.js              [DONE]
      relationshipDetector.js       [DONE]
      aggregationUtils.js            [DONE] shared groupBy/sum/format helpers
      domainClassifier.js             [DONE]
      kpiEngine.js                     [DONE]
      chartEngine.js                    [DONE]
      insightEngine.js                   [DONE]
      forecastEngine.js                   [DONE] linear regression, R² confidence
    ui/
      pulseBar.js                  [INLINE — implemented directly in app.js, not a separate file]
      dashboardRenderer.js          [DONE] Chart.js + ECharts wiring, count-up KPIs
      filterBar.js                   [DONE]
      searchEngine.js                 [DONE] linear scan + inverted index >50k rows
      exportManager.js                 [DONE] PNG/PDF (html2canvas+jsPDF, lazy-loaded)/CSV/Excel
      shareManager.js                   [PENDING] needs backend (secure links, expiry, password) — Track B
      themeManager.js                    [DONE] dark/light/auto
    auth/
      permissionModel.js              [DONE] client-side UI gating only — see section 8
  docs/
    PROJECT_MEMORY.md              [THIS FILE]
    BACKEND_SCAFFOLD.md            [PENDING] Track B
    APK_BUILD_GUIDE.md             [PENDING] Track B
```

## 4. Key architectural decisions (don't relitigate)

1. **Detection is heuristic + statistical, not ML-model-based** — no external AI
   API call required, so the dashboard works fully offline and instantly on any
   dataset size. Column role detection = weighted scoring across (a) header name
   match against synonym dictionaries, (b) value-pattern tests (regex/stat), (c)
   cardinality ratio (id vs category vs metric). Documented in
   `roleDetector.js` header comment.
2. **Single-file-per-concern, ES modules, no bundler** — so the whole thing runs
   by opening `index.html` on a static server (or `file://` fallback for parsers
   that allow it) with zero install step. Matches "no placeholder, real code"
   requirement without adding npm/build complexity that can't be tested here.
3. **Large dataset performance**: parsing is chunked/streamed (PapaParse worker
   mode, SheetJS streaming reader), rendering uses virtual scroll (AG Grid) and
   pre-aggregation before charting (never chart 1M raw points — always
   bucket/aggregate first). This is implemented, not aspirational.
4. **State shape** (`store.js` `AppState`):
   ```
   {
     dataset: { rawRows, columns[], rowCount, sourceFileMeta },
     profile: { columns: [{name, dataType, role, stats, sampleValues}], relationships },
     domain: { type, confidence, alternates },
     kpis: [...], charts: [...], insights: [...], forecasts: [...],
     filters: { active[], available[] },
     ui: { theme, layout, permissionRole }
   }
   ```
   Every engine module is a pure function `(AppState) -> partial AppState`, so
   modules compose without hidden coupling.

## 5. What's tested so far (Module 1)

Executed with real Node runs (not just read-through), bugs found and fixed:

- **typeDetector.js**: ran against a 200-row synthetic sales dataset with
  mixed nulls/high-cardinality text. Found & fixed a real bug — the date
  tester fell back to `Date.parse()`, which is dangerously permissive
  (`Date.parse("ORD-1001")` succeeds as year 1001 in V8) and was
  misclassifying ID columns as dates. Replaced with strict regex-only
  matching. Re-ran: 5/5 assertions pass, `Order ID` now correctly typed
  `id`/`identifier`, not `date`.
- **relationshipDetector.js**: found & fixed a duplicate-hierarchy bug (two
  hierarchy templates collapsing to the same column chain reported it
  twice); added de-dupe by serialized chain.
- **roleDetector.js / buildColumnProfile**: 7/7 assertions pass on an
  11-column sales dataset (order id, date, region, customer, product,
  category, quantity, price, revenue, discount %, status) — every column
  gets the correct role with no manual mapping.
- **parseJSON.js**: found & fixed a real bug — `records.map(flatten)` passed
  `.map()`'s implicit `(index, array)` args into `flatten`'s
  `(prefix, out)` params, corrupting every row after the first. Fixed by
  wrapping in an arrow function. Re-tested: nested-object flattening,
  array-of-primitives joining, bare-array input, and single-object input
  shapes all pass.
- **parseXML.js**: relies on the browser-only `DOMParser` global. No network
  egress is available in this sandbox to install a DOM shim (jsdom), so this
  file was verified by careful manual code review only, not execution —
  called out explicitly rather than silently assumed correct. Re-verify
  first when a real browser/Capacitor environment is available.
- **parseCSV.js / parseExcel.js**: depend on the CDN-loaded PapaParse/SheetJS
  globals — same constraint, verified by code review only pending a real
  browser test (see section 7).
- All 10 JS files pass `node --check` (syntax-valid).

## 7. Known gaps to close first in a real browser

The sandbox here has no network egress and no headless browser, so anything
touching CDN scripts or `DOMParser`/`File`/drag-drop events could not be
executed end-to-end — only unit-tested in isolation via Node where possible.
Before calling Module 1 fully verified, open `index.html` in an actual
browser and confirm: (a) CDN libs load, (b) drag/drop + click-to-browse both
trigger `handleFile`, (c) a real `.xlsx` and a real `.xml` file round-trip
correctly, (d) the service worker registers without console errors.

## 6. Module 2/3 test results (KPI/chart/insight/forecast/filter/search)

Also executed with real Node runs, more real bugs found and fixed:

- **chartEngine.js**: found & fixed a bug where the `Order Date` column (role
  `date`, group `dimension`, high cardinality) leaked into the generic
  dimension-breakdown loop and got treemapped — nonsensical (200+ unique
  dates as treemap tiles). Fixed by excluding `role === 'date'` from that
  loop, since date already gets its own dedicated trend line. Verified with
  a targeted re-test: 0 date-related charts appear outside the trend chart.
- **insightEngine.js**: concentration-risk insight verified with a
  deliberately skewed dataset (one customer at ~71% of revenue) — correctly
  fires as a `warning`-type insight with the exact percentage.
- **kpiEngine.js / domainClassifier.js**: ran end-to-end on a synthetic
  320-row, 8-month sales dataset — domain correctly classified as "Sales"
  (75% confidence, alternates Retail/Finance), KPIs included revenue/profit/
  margin/units/AOV/top-customer with correct MoM delta %, forecast produced
  a 3-month linear projection with R² confidence.
- **filterBar.js / searchEngine.js**: `buildFilters` correctly identifies
  date-range vs multiselect filter types; `applyFilters` verified against
  a categorical filter and a date-range filter; `search()` verified against
  a substring query. All pass.
- Not executable in this sandbox (no network, no browser): `dashboardRenderer.js`
  (needs real Chart.js/ECharts/DOM), `exportManager.js` (needs
  html2canvas/jsPDF CDN + a real canvas), drag-drop event flow. Verified by
  code review only — **flag this explicitly to the user before treating the
  rendering layer as fully proven; test in an actual browser first.**

## 7. Known gaps to close first in a real browser

The sandbox here has no network egress and no headless browser, so anything
touching CDN scripts or `DOMParser`/`File`/drag-drop events could not be
executed end-to-end — only unit-tested in isolation via Node where possible.
Before calling this fully verified, open `index.html` in an actual browser
and confirm: (a) CDN libs load, (b) drag/drop + click-to-browse both trigger
`handleFile`, (c) a real `.xlsx` and a real `.xml` file round-trip
correctly, (d) charts actually render (Chart.js donut/line/hbar/scatter +
ECharts treemap/sunburst), (e) PNG/PDF export produces a real file, (f) the
service worker registers without console errors.

## 8. Track B (backend/auth/APK) — status

Being added now as a separate `/backend` folder (Express + JWT + SQLite) —
this is a real, runnable local scaffold, but it is NOT deployed anywhere by
this session (no hosting, no live DB). See `docs/DEPLOYMENT_GUIDE.md` for
exact steps to (a) push to GitHub, (b) deploy the frontend PWA to a custom
domain, (c) deploy the backend, (d) wire the two together, (e) wrap as an
Android APK via Capacitor. Client-side `permissionModel.js` gates the UI
only — real enforcement is `backend/middleware/auth.js`'s `requireRole()`;
the frontend currently hardcodes `currentRole = 'creator'` in `app.js` until
Track B is wired in (search for `TRACK_B_TODO` there).

## 9. Next module to build (always keep this current)

Track B backend scaffold is now built: `backend/server.js`, `backend/db/index.js`
(SQLite, with `PRAGMA foreign_keys=ON` fixed — a real bug caught in review:
SQLite silently ignores `ON DELETE CASCADE` without it), `backend/routes/
{auth,datasets,share}.js`, `backend/middleware/auth.js`. Could not run
`npm install` in this sandbox (registry returns 403 at the sandbox's policy
level, confirmed twice) — verified by syntax check (`node --check`, all
pass) and careful manual review only. **User must run `npm install` and
`npm run dev` themselves to confirm it boots.**

`docs/GITHUB_SETUP.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/APK_BUILD_GUIDE.md`,
and root `README.md` are written.

→ **Next: wire `js/app.js`'s hardcoded `currentRole`/upload flow to the real
backend** (`POST /api/auth/login`, store JWT, `POST /api/datasets` to persist,
`GET /api/share/:id` consumption view) — the `TRACK_B_TODO` comment in
`js/app.js` marks exactly where. Also still open: Google OAuth/OTP login
(needs user-provided credentials), AG Grid virtual scroll for 1M+ rows,
`shareManager.js` UI (backend route exists, no frontend UI calls it yet).
