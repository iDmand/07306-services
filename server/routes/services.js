const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

function ownsProvider(userId, providerId) {
  return db.prepare('SELECT id FROM providers WHERE id = ? AND user_id = ?').get(providerId, userId);
}

// GET /api/providers/:providerId/services
router.get('/', (req, res) => {
  const services = db.prepare(
    'SELECT * FROM services WHERE provider_id = ? AND is_active = 1'
  ).all(req.params.providerId);
  res.json(services);
});

// POST /api/providers/:providerId/services
router.post('/', requireAuth, (req, res) => {
  if (!ownsProvider(req.user.id, req.params.providerId)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const { name, price, duration_minutes } = req.body;
  if (!name || price == null || !duration_minutes) {
    return res.status(400).json({ error: 'name, price, duration_minutes required' });
  }
  const result = db.prepare(
    'INSERT INTO services (provider_id, name, price, duration_minutes) VALUES (?, ?, ?, ?)'
  ).run(req.params.providerId, name, price, duration_minutes);
  res.json({ id: result.lastInsertRowid });
});

// PUT /api/services/:id
router.put('/:id', requireAuth, (req, res) => {
  const svc = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (!svc) return res.status(404).json({ error: 'Not found' });
  if (!ownsProvider(req.user.id, svc.provider_id)) return res.status(403).json({ error: 'Forbidden' });

  const { name, price, duration_minutes } = req.body;
  db.prepare('UPDATE services SET name=?, price=?, duration_minutes=? WHERE id=?')
    .run(name ?? svc.name, price ?? svc.price, duration_minutes ?? svc.duration_minutes, svc.id);
  res.json({ ok: true });
});

// DELETE /api/services/:id
router.delete('/:id', requireAuth, (req, res) => {
  const svc = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (!svc) return res.status(404).json({ error: 'Not found' });
  if (!ownsProvider(req.user.id, svc.provider_id)) return res.status(403).json({ error: 'Forbidden' });

  db.prepare('UPDATE services SET is_active = 0 WHERE id = ?').run(svc.id);
  res.json({ ok: true });
});

module.exports = router;
