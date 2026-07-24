/**
 * store.js
 * Central application state + IndexedDB persistence (offline support).
 * Every engine module receives AppState and returns a partial patch;
 * app.js is the only place that mutates the singleton.
 * State shape documented in docs/PROJECT_MEMORY.md section 4.
 */

const DB_NAME = 'ai-dashboard-builder';
const DB_VERSION = 1;
const STORE_NAME = 'datasets';

class Store {
  constructor() {
    this.state = {
      dataset: null,      // { rawRows, columns, rowCount, sourceFileMeta }
      profile: null,      // { columns: [...], relationships: [...] }
      domain: null,        // { type, confidence, alternates }
      kpis: [],
      charts: [],
      insights: [],
      forecasts: [],
      filters: { active: [], available: [] },
      ui: { theme: 'dark', layout: 'auto', permissionRole: 'creator' },
    };
    this._listeners = [];
    this._db = null;
  }

  subscribe(fn) { this._listeners.push(fn); return () => { this._listeners = this._listeners.filter(l => l !== fn); }; }

  patch(partial) {
    this.state = { ...this.state, ...partial };
    this._listeners.forEach(fn => fn(this.state));
  }

  async openDB() {
    if (this._db) return this._db;
    this._db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this._db;
  }

  async persistDataset(id, payload) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id, ...payload, savedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async loadDataset(id) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async listDatasets() {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
}

export const store = new Store();
