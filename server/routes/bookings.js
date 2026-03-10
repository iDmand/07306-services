const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendBookingConfirmation, sendStatusUpdate } = require('../email');

// POST /api/bookings
router.post('/', requireAuth, (req, res) => {
  const { provider_id, service_id, date, start_time, notes } = req.body;
  if (!provider_id || !service_id || !date || !start_time) {
    return res.status(400).json({ error: 'provider_id, service_id, date, start_time required' });
  }

  const service = db.prepare('SELECT * FROM services WHERE id = ? AND provider_id = ? AND is_active = 1')
    .get(service_id, provider_id);
  if (!service) return res.status(404).json({ error: 'Service not found' });

  const toMinutes = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const toTime = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const startMin = toMinutes(start_time);
  const endMin = startMin + service.duration_minutes;
  const end_time = toTime(endMin);

  // Check for conflicts
  const conflict = db.prepare(`
    SELECT id FROM bookings
    WHERE provider_id = ? AND date = ? AND status != 'cancelled'
    AND NOT (end_time <= ? OR start_time >= ?)
  `).get(provider_id, date, start_time, end_time);

  if (conflict) return res.status(409).json({ error: 'Time slot already booked' });

  const result = db.prepare(`
    INSERT INTO bookings (provider_id, customer_id, service_id, date, start_time, end_time, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(provider_id, req.user.id, service_id, date, start_time, end_time, notes || '');

  res.json({ bookingId: result.lastInsertRowid });

  // Send confirmation emails (fire-and-forget)
  const providerRow = db.prepare('SELECT p.name, p.address, u.email FROM providers p JOIN users u ON p.user_id = u.id WHERE p.id = ?').get(provider_id);
  if (providerRow && req.user.email) {
    sendBookingConfirmation({
      customerEmail: req.user.email,
      customerName: req.user.name,
      providerEmail: providerRow.email,
      providerName: providerRow.name,
      providerAddress: providerRow.address,
      serviceName: service.name,
      date,
      startTime: start_time,
      endTime: end_time,
    }).catch(() => {});
  }
});

// GET /api/bookings — returns bookings for the logged-in user (as customer or provider)
router.get('/', requireAuth, (req, res) => {
  let bookings;
  if (req.user.role === 'provider') {
    const provider = db.prepare('SELECT id FROM providers WHERE user_id = ?').get(req.user.id);
    if (!provider) return res.json([]);
    bookings = db.prepare(`
      SELECT b.*, s.name AS service_name, s.price, s.duration_minutes,
             u.name AS customer_name, u.email AS customer_email,
             p.name AS provider_name
      FROM bookings b
      JOIN services s ON b.service_id = s.id
      JOIN users u ON b.customer_id = u.id
      JOIN providers p ON b.provider_id = p.id
      WHERE b.provider_id = ?
      ORDER BY b.date DESC, b.start_time DESC
    `).all(provider.id);
  } else {
    bookings = db.prepare(`
      SELECT b.*, s.name AS service_name, s.price, s.duration_minutes,
             p.name AS provider_name, p.address AS provider_address
      FROM bookings b
      JOIN services s ON b.service_id = s.id
      JOIN providers p ON b.provider_id = p.id
      WHERE b.customer_id = ?
      ORDER BY b.date DESC, b.start_time DESC
    `).all(req.user.id);
  }
  res.json(bookings);
});

// PATCH /api/bookings/:id — cancel or confirm
router.patch('/:id', requireAuth, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });

  const provider = db.prepare('SELECT user_id FROM providers WHERE id = ?').get(booking.provider_id);
  const isProvider = provider?.user_id === req.user.id;
  const isCustomer = booking.customer_id === req.user.id;

  if (!isProvider && !isCustomer) return res.status(403).json({ error: 'Forbidden' });

  const { status } = req.body;
  const allowed = isProvider ? ['confirmed', 'cancelled'] : ['cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, booking.id);
  res.json({ ok: true });

  // Send status update email to the other party (fire-and-forget)
  const full = db.prepare(`
    SELECT b.date, b.start_time, b.end_time,
           s.name AS service_name,
           p.name AS provider_name,
           cu.email AS customer_email, cu.name AS customer_name,
           pu.email AS provider_email, pu.name AS provider_user_name
    FROM bookings b
    JOIN services s ON b.service_id = s.id
    JOIN providers p ON b.provider_id = p.id
    JOIN users cu ON b.customer_id = cu.id
    LEFT JOIN users pu ON p.user_id = pu.id
    WHERE b.id = ?
  `).get(booking.id);

  if (full) {
    // Notify the party who didn't make the change
    const notifyEmail = isProvider ? full.customer_email : full.provider_email;
    const notifyName = isProvider ? full.customer_name : full.provider_user_name;
    const actorName = isProvider ? full.provider_name : full.customer_name;
    if (notifyEmail) {
      sendStatusUpdate({
        toEmail: notifyEmail,
        toName: notifyName,
        actorName,
        serviceName: full.service_name,
        providerName: full.provider_name,
        date: full.date,
        startTime: full.start_time,
        status,
      }).catch(() => {});
    }
  }
});

module.exports = router;
