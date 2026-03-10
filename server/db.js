const Database = require('better-sqlite3');
const path = require('path');
const providers_seed = require('./data/providers.json');

const db = new Database(path.join(__dirname, 'data', 'bookings.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ────────────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    google_id  TEXT    UNIQUE,
    email      TEXT    UNIQUE,
    name       TEXT,
    avatar     TEXT,
    role       TEXT    NOT NULL DEFAULT 'customer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS providers (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER REFERENCES users(id),
    name         TEXT    NOT NULL,
    category     TEXT    NOT NULL,
    address      TEXT,
    phone        TEXT,
    description  TEXT,
    rating       REAL    DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    is_active    INTEGER DEFAULT 1,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    provider_id      INTEGER NOT NULL REFERENCES providers(id),
    name             TEXT    NOT NULL,
    price            REAL    NOT NULL,
    duration_minutes INTEGER NOT NULL,
    is_active        INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS availability (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    provider_id  INTEGER NOT NULL REFERENCES providers(id),
    day_of_week  INTEGER NOT NULL,
    start_time   TEXT    NOT NULL,
    end_time     TEXT    NOT NULL,
    UNIQUE(provider_id, day_of_week)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    provider_id INTEGER NOT NULL REFERENCES providers(id),
    customer_id INTEGER NOT NULL REFERENCES users(id),
    service_id  INTEGER NOT NULL REFERENCES services(id),
    date        TEXT    NOT NULL,
    start_time  TEXT    NOT NULL,
    end_time    TEXT    NOT NULL,
    status      TEXT    NOT NULL DEFAULT 'pending',
    notes       TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── Seed ──────────────────────────────────────────────────────────────────────

const seedProviders = db.transaction(() => {
  const count = db.prepare('SELECT COUNT(*) as c FROM providers').get().c;
  if (count > 0) return;

  const insertProvider = db.prepare(`
    INSERT INTO providers (id, user_id, name, category, address, phone, description, rating, review_count)
    VALUES (@id, NULL, @name, @category, @address, @phone, @description, @rating, @review_count)
  `);
  const insertService = db.prepare(`
    INSERT INTO services (provider_id, name, price, duration_minutes)
    VALUES (@provider_id, @name, @price, @duration_minutes)
  `);
  // Default availability Mon-Sat 9am-7pm
  const insertAvail = db.prepare(`
    INSERT OR IGNORE INTO availability (provider_id, day_of_week, start_time, end_time)
    VALUES (@provider_id, @day_of_week, '09:00', '19:00')
  `);

  for (const p of providers_seed) {
    insertProvider.run({
      id: p.id,
      name: p.name,
      category: p.category,
      address: p.address || '',
      phone: p.phone || '',
      description: p.description || '',
      rating: p.rating || 0,
      review_count: p.reviewCount || 0,
    });
    for (const svc of (p.services || [])) {
      const durationMin = parseInt(svc.duration) || 30;
      insertService.run({
        provider_id: p.id,
        name: svc.name,
        price: svc.price,
        duration_minutes: durationMin,
      });
    }
    // Mon–Sat (1–6)
    for (let day = 1; day <= 6; day++) {
      insertAvail.run({ provider_id: p.id, day_of_week: day });
    }
  }
});

seedProviders();

// Migrate: add rating/review_count if missing (for existing DBs)
try { db.exec('ALTER TABLE providers ADD COLUMN rating REAL DEFAULT 0'); } catch {}
try { db.exec('ALTER TABLE providers ADD COLUMN review_count INTEGER DEFAULT 0'); } catch {}

module.exports = db;
