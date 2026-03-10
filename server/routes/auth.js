const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../db');

const router = express.Router();

// ── Passport strategy ────────────────────────────────────────────────────────

const googleConfigured = process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_ID !== 'your-google-client-id';

if (googleConfigured) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.SERVER_URL
      ? `${process.env.SERVER_URL}/api/auth/google/callback`
      : '/api/auth/google/callback',
  }, (accessToken, refreshToken, profile, done) => {
    const googleId = profile.id;
    const email = profile.emails?.[0]?.value || '';
    const name = profile.displayName || '';
    const avatar = profile.photos?.[0]?.value || '';

    let user = db.prepare('SELECT * FROM users WHERE google_id = ?').get(googleId);
    if (!user) {
      const result = db.prepare(
        'INSERT INTO users (google_id, email, name, avatar) VALUES (?, ?, ?, ?)'
      ).run(googleId, email, name, avatar);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    } else {
      db.prepare('UPDATE users SET name = ?, avatar = ? WHERE id = ?')
        .run(name, avatar, user.id);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    }
    done(null, user);
  }));
}

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  done(null, user || false);
});

// ── Routes ───────────────────────────────────────────────────────────────────

// Start Google OAuth
router.get('/google', (req, res, next) => {
  if (!googleConfigured) return res.status(503).json({ error: 'Google OAuth not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env' });
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

// Google callback
router.get('/google/callback',
  (req, res, next) => {
    if (!googleConfigured) return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/?auth=failed`);
    const appUrl = process.env.SERVER_URL || process.env.CLIENT_URL || 'http://localhost:5173';
    passport.authenticate('google', { session: false, failureRedirect: `${appUrl}/?auth=failed` })(req, res, next);
  },
  (req, res) => {
    req.session.userId = req.user.id;
    const appUrl = process.env.SERVER_URL || process.env.CLIENT_URL || 'http://localhost:5173';
    req.session.save(() => {
      res.redirect(`${appUrl}/auth/callback`);
    });
  }
);

// Current user
router.get('/me', (req, res) => {
  if (!req.session?.userId) return res.json({ user: null });
  const user = db.prepare('SELECT id, email, name, avatar, role FROM users WHERE id = ?')
    .get(req.session.userId);
  if (!user) return res.json({ user: null });

  const provider = user.role === 'provider'
    ? db.prepare('SELECT id FROM providers WHERE user_id = ?').get(user.id)
    : null;

  res.json({ user: { ...user, providerId: provider?.id || null } });
});

// Demo login (for testing without Google OAuth)
router.post('/demo', (req, res) => {
  const role = req.body.role === 'provider' ? 'provider' : 'customer';
  const email = `demo-${role}@07306services.test`;

  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    const result = db.prepare(
      'INSERT INTO users (google_id, email, name, avatar, role) VALUES (?, ?, ?, ?, ?)'
    ).run(`demo-${role}`, email, `Demo ${role.charAt(0).toUpperCase() + role.slice(1)}`, '', role);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  }

  req.session.userId = user.id;
  req.session.save(() => res.json({ ok: true, user }));
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = router;
