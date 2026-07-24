/**
 * searchEngine.js
 * Instant search across every column of the raw dataset. For datasets under
 * ~50k rows this is fast enough as a linear scan with debouncing; beyond
 * that, a pre-built inverted index (buildIndex) keeps it responsive without
 * needing a server round-trip.
 */
const DEBOUNCE_MS = 150;
const INDEX_THRESHOLD = 50000;

let debounceTimer = null;
let invertedIndex = null; // Map<token, Set<rowIndex>>

export function initSearch(inputEl, rows, onResults) {
  inputEl.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const query = inputEl.value.trim();
      onResults(query ? search(rows, query) : []);
    }, DEBOUNCE_MS);
  });
}

export function buildIndex(rows) {
  invertedIndex = new Map();
  rows.forEach((row, i) => {
    for (const val of Object.values(row)) {
      if (val === null || val === undefined) continue;
      const token = String(val).toLowerCase();
      if (!invertedIndex.has(token)) invertedIndex.set(token, new Set());
      invertedIndex.get(token).add(i);
    }
  });
}

export function search(rows, query) {
  const q = query.toLowerCase();
  if (rows.length > INDEX_THRESHOLD && invertedIndex) {
    const matches = new Set();
    for (const [token, rowSet] of invertedIndex) {
      if (token.includes(q)) rowSet.forEach((i) => matches.add(i));
    }
    return [...matches].slice(0, 200).map((i) => rows[i]);
  }
  return rows.filter((row) => Object.values(row).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q))).slice(0, 200);
}
