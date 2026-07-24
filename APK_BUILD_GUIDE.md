import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const shareRouter = Router();

/** POST /api/share  { datasetId, password?, expiresInHours? }
 *  Creator-only — matches "only creator can... manage permissions". */
shareRouter.post('/', requireAuth, requireRole('creator'), (req, res) => {
  const { datasetId, password, expiresInHours } = req.body || {};
  const dataset = db.prepare('SELECT id, owner_id FROM datasets WHERE id = ?').get(datasetId);
  if (!dataset) return res.status(404).json({ error: 'Dataset not found.' });
  if (dataset.owner_id !== req.user.id) return res.status(403).json({ error: 'Not your dataset.' });

  const id = nanoid(12); // this token IS the shareable link id — keep it unguessable
  const passwordHash = password ? bcrypt.hashSync(password, 12) : null;
  const expiresAt = expiresInHours ? new Date(Date.now() + expiresInHours * 3600 * 1000).toISOString() : null;

  db.prepare('INSERT INTO share_links (id, dataset_id, password_hash, expires_at, view_only) VALUES (?, ?, ?, ?, 1)')
    .run(id, datasetId, passwordHash, expiresAt);

  res.status(201).json({
    shareId: id,
    url: `${req.protocol}://${req.get('host')}/share/${id}`, // frontend route that consumes GET /api/share/:id
    expiresAt,
    passwordProtected: !!passwordHash,
  });
});

/** GET /api/share/:id  ?password=...  — public, unauthenticated (that's the point) */
shareRouter.get('/:id', (req, res) => {
  const link = db.prepare('SELECT * FROM share_links WHERE id = ?').get(req.params.id);
  if (!link) return res.status(404).json({ error: 'This link is invalid or has been revoked.' });
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return res.status(410).json({ error: 'This link has expired.' });
  }
  if (link.password_hash) {
    const supplied = req.query.password || '';
    if (!bcrypt.compareSync(supplied, link.password_hash)) {
      return res.status(401).json({ error: 'Password required or incorrect.' });
    }
  }
  const dataset = db.prepare('SELECT * FROM datasets WHERE id = ?').get(link.dataset_id);
  if (!dataset) return res.status(404).json({ error: 'Underlying dataset was deleted.' });

  res.json({
    name: dataset.name,
    domainType: dataset.domain_type,
    columnProfile: JSON.parse(dataset.profile_json),
    rows: JSON.parse(dataset.rows_json),
    viewOnly: !!link.view_only, // frontend must hide upload/delete/export-raw when true
  });
});

/** DELETE /api/share/:id — revoke a link early, creator only */
shareRouter.delete('/:id', requireAuth, requireRole('creator'), (req, res) => {
  db.prepare('DELETE FROM share_links WHERE id = ?').run(req.params.id);
  res.status(204).end();
});
