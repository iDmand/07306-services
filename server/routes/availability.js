const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET /api/providers/:providerId/availability
router.get('/', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM availability WHERE provider_id = ? ORDER BY day_of_week'
  ).all(req.params.providerId);
  res.json(rows);
});

// PUT /api/providers/:providerId/availability
// Body: [{ day_of_week, start_time, end_time }]
router.put('/', requireAuth, (req, res) => {
  const provider = db.prepare('SELECT id FROM providers WHERE id = ? AND user_id = ?')
    .get(req.params.providerId, req.user.id);
  if (!provider) return res.status(403).json({ error: 'Forbidden' });

  const slots = req.body;
  if (!Array.isArray(slots)) return res.status(400).json({ error: 'Expected array' });

  const upsert = db.prepare(`
    INSERT INTO availability (provider_id, day_of_week, start_time, end_time)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(provider_id, day_of_week)
    DO UPDATE SET start_time = excluded.start_time, end_time = excluded.end_time
  `);
  const del = db.prepare('DELETE FROM availability WHERE provider_id = ? AND day_of_week = ?');

  const run = db.transaction(() => {
    for (const slot of slots) {
      if (slot.enabled === false) {
        del.run(req.params.providerId, slot.day_of_week);
      } else {
        upsert.run(req.params.providerId, slot.day_of_week, slot.start_time, slot.end_time);
      }
    }
  });
  run();
  res.json({ ok: true });
});

// GET /api/providers/:providerId/slots?date=YYYY-MM-DD
router.get('/slots', (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date required' });

  const dayOfWeek = new Date(date + 'T12:00:00').getDay(); // avoid timezone issues
  const avail = db.prepare(
    'SELECT * FROM availability WHERE provider_id = ? AND day_of_week = ?'
  ).get(req.params.providerId, dayOfWeek);

  if (!avail) return res.json([]);

  // Generate 30-min slots within availability window
  const toMinutes = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const toTime = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const start = toMinutes(avail.start_time);
  const end = toMinutes(avail.end_time);
  const allSlots = [];
  for (let t = start; t + 30 <= end; t += 30) {
    allSlots.push(toTime(t));
  }

  // Remove already-booked slots
  const booked = db.prepare(`
    SELECT start_time, end_time FROM bookings
    WHERE provider_id = ? AND date = ? AND status != 'cancelled'
  `).all(req.params.providerId, date);

  const bookedMinutes = booked.map(b => ({
    start: toMinutes(b.start_time),
    end: toMinutes(b.end_time),
  }));

  const available = allSlots.filter(slot => {
    const slotStart = toMinutes(slot);
    return !bookedMinutes.some(b => slotStart >= b.start && slotStart < b.end);
  });

  res.json(available);
});

module.exports = router;
