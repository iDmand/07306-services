const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET /api/providers?category=&q=
router.get('/', (req, res) => {
  const { category, q } = req.query;
  let sql = 'SELECT * FROM providers WHERE is_active = 1';
  const params = [];
  if (category) { sql += ' AND category = ?'; params.push(category.toLowerCase()); }
  if (q) {
    sql += ' AND (name LIKE ? OR category LIKE ? OR address LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += ' ORDER BY name ASC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

// GET /api/providers/:id
router.get('/:id', (req, res) => {
  const provider = db.prepare('SELECT * FROM providers WHERE id = ? AND is_active = 1').get(req.params.id);
  if (!provider) return res.status(404).json({ error: 'Not found' });
  const services = db.prepare('SELECT * FROM services WHERE provider_id = ? AND is_active = 1').all(provider.id);
  res.json({ ...provider, services });
});

// POST /api/providers — onboard as provider
router.post('/', requireAuth, (req, res) => {
  const { name, category, address, phone, description } = req.body;
  if (!name || !category) return res.status(400).json({ error: 'name and category required' });

  const existing = db.prepare('SELECT id FROM providers WHERE user_id = ?').get(req.user.id);
  if (existing) return res.status(409).json({ error: 'Already a provider', providerId: existing.id });

  const result = db.prepare(
    'INSERT INTO providers (user_id, name, category, address, phone, description) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.user.id, name, category, address || '', phone || '', description || '');

  db.prepare("UPDATE users SET role = 'provider' WHERE id = ?").run(req.user.id);

  res.json({ providerId: result.lastInsertRowid });
});

// PUT /api/providers/:id — update profile
router.put('/:id', requireAuth, (req, res) => {
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(req.params.id);
  if (!provider) return res.status(404).json({ error: 'Not found' });
  if (provider.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const { name, category, address, phone, description } = req.body;
  db.prepare(
    'UPDATE providers SET name=?, category=?, address=?, phone=?, description=? WHERE id=?'
  ).run(
    name || provider.name, category || provider.category,
    address ?? provider.address, phone ?? provider.phone,
    description ?? provider.description, provider.id
  );
  res.json({ ok: true });
});

module.exports = router;
