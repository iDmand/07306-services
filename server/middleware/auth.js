const db = require('../db');

function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  req.user = user;
  next();
}

function requireProvider(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Provider access only' });
    }
    next();
  });
}

module.exports = { requireAuth, requireProvider };
