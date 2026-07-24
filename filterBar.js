/* ============================================================
   DESIGN TOKENS — "Control Room" system
   Source of truth: docs/PROJECT_MEMORY.md section 1
   Do not hardcode colors/fonts anywhere else — reference these.
   ============================================================ */
:root {
  /* Surfaces */
  --bg-void: #0A0E14;
  --bg-panel: #10151F;
  --bg-panel-raised: #161C29;
  --line: #232B3B;
  --line-soft: #1A2130;

  /* Signal (brand/accent) */
  --signal: #2DE1C2;
  --signal-dim: #1B8F7C;
  --signal-glow: rgba(45, 225, 194, 0.10);

  /* Status */
  --warn: #F5A623;
  --danger: #F5566B;
  --success: #6FE07C;

  /* Text */
  --text-hi: #ECEFF4;
  --text-mid: #9AA5B8;
  --text-low: #5C6579;

  /* Chart categorical palette (colorblind-safe, 8-step) */
  --c1: #2DE1C2;
  --c2: #5B8CFF;
  --c3: #F5A623;
  --c4: #F5566B;
  --c5: #B98CFF;
  --c6: #6FE07C;
  --c7: #FF8FB3;
  --c8: #7FD4FF;

  /* Typography */
  --font-display: 'Space Grotesk', sans-serif;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Scale */
  --fs-xs: 0.72rem;
  --fs-sm: 0.82rem;
  --fs-base: 0.92rem;
  --fs-md: 1.05rem;
  --fs-lg: 1.4rem;
  --fs-xl: 1.9rem;
  --fs-kpi: 2.4rem;

  /* Spacing (8px base) */
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 24px;
  --sp-6: 32px;
  --sp-7: 48px;

  /* Radius */
  --r-sm: 6px;
  --r-md: 10px;
  --r-lg: 16px;

  /* Motion */
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --dur-fast: 160ms;
  --dur-base: 240ms;
  --dur-slow: 320ms;
}

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}

/* Chart palette as an ordered JS-readable list (via CSS var) for chart engine */
:root { --chart-palette: var(--c1), var(--c2), var(--c3), var(--c4), var(--c5), var(--c6), var(--c7), var(--c8); }
