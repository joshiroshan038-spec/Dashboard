import jwt from 'jsonwebtoken';

/** Verifies the Bearer JWT and attaches { id, email, role } to req.user. */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing or malformed Authorization header.' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

/** Use after requireAuth. This is the REAL permission check — the frontend's
 *  permissionModel.js only hides buttons; this is what actually stops a
 *  viewer from calling a creator-only endpoint directly. */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires role: ${allowedRoles.join(' or ')}.` });
    }
    next();
  };
}
