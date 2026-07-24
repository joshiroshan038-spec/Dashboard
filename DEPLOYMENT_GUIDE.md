import { Router } from 'express';
import { nanoid } from 'nanoid';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const datasetsRouter = Router();
datasetsRouter.use(requireAuth); // every dataset route requires a logged-in user

/** GET /api/datasets — list datasets owned by the current creator (viewers
 *  see datasets shared with them once share_links is wired to a viewer's
 *  visible-list query — left as a follow-up, noted in DEPLOYMENT_GUIDE.md). */
datasetsRouter.get('/', (req, res) => {
  const rows = db.prepare(
    'SELECT id, name, row_count, column_count, domain_type, created_at FROM datasets WHERE owner_id = ? ORDER BY created_at DESC',
  ).all(req.user.id);
  res.json({ datasets: rows });
});

/** POST /api/datasets — creator uploads a processed dataset (the frontend
 *  already ran ingestion + the AI engine client-side; this just persists
 *  the result so it can be reopened/shared later). */
datasetsRouter.post('/', requireRole('creator'), (req, res) => {
  const {
    name, rowCount, columnCount, domainType, columnProfile, rows,
  } = req.body || {};
  if (!name || !Array.isArray(rows) || !Array.isArray(columnProfile)) {
    return res.status(400).json({ error: 'name, columnProfile[], and rows[] are required.' });
  }
  const id = nanoid();
  db.prepare(`INSERT INTO datasets (id, owner_id, name, row_count, column_count, domain_type, profile_json, rows_json)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, req.user.id, name, rowCount ?? rows.length, columnCount ?? columnProfile.length, domainType ?? null, JSON.stringify(columnProfile), JSON.stringify(rows));
  res.status(201).json({ id });
});

/** GET /api/datasets/:id — full dataset (owner only, for now) */
datasetsRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM datasets WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Dataset not found.' });
  if (row.owner_id !== req.user.id) return res.status(403).json({ error: 'Not your dataset.' });
  res.json({
    id: row.id, name: row.name, rowCount: row.row_count, columnCount: row.column_count,
    domainType: row.domain_type, columnProfile: JSON.parse(row.profile_json), rows: JSON.parse(row.rows_json),
  });
});

/** DELETE /api/datasets/:id — creator only, matching the original spec's
 *  "only creator can delete/replace data" requirement */
datasetsRouter.delete('/:id', requireRole('creator'), (req, res) => {
  const row = db.prepare('SELECT owner_id FROM datasets WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Dataset not found.' });
  if (row.owner_id !== req.user.id) return res.status(403).json({ error: 'Not your dataset.' });
  db.prepare('DELETE FROM datasets WHERE id = ?').run(req.params.id);
  res.status(204).end();
});
