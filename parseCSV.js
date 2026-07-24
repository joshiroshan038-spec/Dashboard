/**
 * exportManager.js
 * All exports run entirely client-side (no server round-trip):
 *  - PNG/PDF: html2canvas snapshots #main-content, jsPDF wraps it as a page
 *  - CSV/Excel: SheetJS writes the raw (optionally filtered) rows
 * CDN libs (html2canvas, jsPDF) are loaded lazily on first export click so
 * they never slow down the initial page load for users who don't export.
 */
let libsLoaded = false;

async function ensureExportLibs() {
  if (libsLoaded) return;
  await Promise.all([
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'),
  ]);
  libsLoaded = true;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

export async function exportAsPNG(targetEl = document.getElementById('main-content'), filename = 'dashboard.png') {
  await ensureExportLibs();
  const canvas = await html2canvas(targetEl, { backgroundColor: '#0A0E14', scale: 2 });
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function exportAsPDF(targetEl = document.getElementById('main-content'), filename = 'dashboard.pdf') {
  await ensureExportLibs();
  const canvas = await html2canvas(targetEl, { backgroundColor: '#0A0E14', scale: 2 });
  const { jsPDF } = window.jspdf;
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: canvas.width > canvas.height ? 'landscape' : 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
  pdf.save(filename);
}

export function exportAsCSV(rows, filename = 'data.csv') {
  if (!rows.length) return;
  const columns = Object.keys(rows[0]);
  const escapeCell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.join(','), ...rows.map((r) => columns.map((c) => escapeCell(r[c])).join(','))];
  downloadBlob(lines.join('\n'), filename, 'text/csv');
}

export function exportAsExcel(rows, filename = 'data.xlsx') {
  if (typeof XLSX === 'undefined' || !rows.length) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, filename);
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}
