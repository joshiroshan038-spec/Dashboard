import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import { db } from '../db/index.js';

export const authRouter = Router();

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/** POST /api/auth/register  { email, password, role? } — first registered
 *  user in an empty DB becomes 'creator' automatically; everyone after
 *  defaults to 'viewer' unless promoted by an existing creator. */
authRouter.post('/register', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and an 8+ character password are required.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const role = userCount === 0 ? 'creator' : 'viewer';
  const id = nanoid();
  const passwordHash = bcrypt.hashSync(password, 12);

  db.prepare('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(id, email, passwordHash, role);
  const user = { id, email, role };
  res.status(201).json({ token: signToken(user), user });
});

/** POST /api/auth/login  { email, password } */
authRouter.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password || '', row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = { id: row.id, email: row.email, role: row.role };
  res.json({ token: signToken(user), user });
});

/** GET /api/auth/me — verify a token / fetch current user, used on app boot */
authRouter.get('/me', (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not authenticated.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ user: payload });
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
});

/**
 * NOTE on Google login / OTP login (from the original spec):
 * Both need real external setup this scaffold can't do for you —
 *   - Google login: OAuth client ID/secret from Google Cloud Console, then
 *     verify the returned ID token server-side (google-auth-library).
 *   - OTP login: an SMS/email provider (Twilio, SES, etc.) to actually
 *     deliver the code, plus a short-lived otp_codes table here.
 * Both slot into this same authRouter + signToken() pattern once you have
 * the provider credentials — ask me to wire either one in and I will,
 * once you've created the credentials.
 */
