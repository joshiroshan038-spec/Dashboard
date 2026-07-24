/**
 * themeManager.js
 * Dark (default "Control Room") / Light / Auto. Light theme keeps the exact
 * same signal/chart palette (brand consistency in exports & screenshots)
 * but flips the surface + text tokens for daylight readability.
 */
const LIGHT_OVERRIDES = {
  '--bg-void': '#F5F7FA',
  '--bg-panel': '#FFFFFF',
  '--bg-panel-raised': '#EEF1F6',
  '--line': '#DCE1EA',
  '--line-soft': '#E7EBF2',
  '--text-hi': '#12151C',
  '--text-mid': '#4B5468',
  '--text-low': '#8A93A6',
};

export function applyTheme(mode) {
  const root = document.documentElement;
  if (mode === 'light') {
    Object.entries(LIGHT_OVERRIDES).forEach(([k, v]) => root.style.setProperty(k, v));
  } else if (mode === 'dark') {
    Object.keys(LIGHT_OVERRIDES).forEach((k) => root.style.removeProperty(k));
  } else if (mode === 'auto') {
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    applyTheme(prefersLight ? 'light' : 'dark');
    return;
  }
  localStorage.setItem('dashboard-theme', mode);
  document.body.dataset.theme = mode;
}

export function initTheme() {
  const saved = localStorage.getItem('dashboard-theme') || 'dark';
  applyTheme(saved);
  return saved;
}
