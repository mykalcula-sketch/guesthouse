// Generated from src/db/database.ts by npm run build:vercel — edit the file in src/, not this one.
// Database schema and set-up. Works with a local SQLite file or an online Turso
// database (see client.ts) — the SQL is the same.
//
// The most important rule lives INSIDE the database: the `no_overlap_*`
// triggers make it impossible to store two CONFIRMED / CHECKED-IN / COMPLETED
// bookings for the same unit on overlapping nights — even if two people click
// "confirm" at the same moment. Pending requests never block a unit.

import { openLocal, openTurso,         } from './client.js';

                                      

export const BOOKING_STATUSES = ['NEW', 'CONTACTED', 'PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'REJECTED', 'CANCELLED']         ;
                                                              

/** Statuses that occupy a unit. Pending requests (NEW, CONTACTED, PENDING_PAYMENT) do not. */
export const BLOCKING_STATUSES                  = ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'];
/** Statuses where the family still needs to do something. */
export const FOLLOW_UP_STATUSES                  = ['NEW', 'CONTACTED', 'PENDING_PAYMENT'];

export const PAYMENT_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED']         ;
                                                              

const list = (values                   ) => values.map((v) => `'${v}'`).join(', ');
const BLOCKING = list(BLOCKING_STATUSES);

const MIGRATIONS           = [
  `
  CREATE TABLE bookings (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    reference         TEXT NOT NULL UNIQUE,
    idempotency_key   TEXT UNIQUE,
    source            TEXT NOT NULL DEFAULT 'website' CHECK (source IN ('website', 'admin')),
    full_name         TEXT NOT NULL,
    email             TEXT,
    phone             TEXT NOT NULL,
    country           TEXT,
    requested_unit_id TEXT,
    unit_id           TEXT,
    check_in          TEXT NOT NULL CHECK (check_in GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    check_out         TEXT NOT NULL CHECK (check_out GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    guests            INTEGER NOT NULL CHECK (guests >= 1),
    message           TEXT,
    contact_method    TEXT NOT NULL CHECK (contact_method IN ('whatsapp', 'phone', 'email')),
    status            TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN (${list(BOOKING_STATUSES)})),
    payment_status    TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN (${list(PAYMENT_STATUSES)})),
    quoted_amount     REAL CHECK (quoted_amount IS NULL OR quoted_amount >= 0),
    quoted_currency   TEXT CHECK (quoted_currency IS NULL OR quoted_currency IN ('ETB', 'USD')),
    created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK (check_out > check_in)
  );
  CREATE INDEX bookings_unit_dates ON bookings (unit_id, check_in, check_out);
  CREATE INDEX bookings_status ON bookings (status);

  CREATE TABLE booking_notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    author     TEXT NOT NULL,
    body       TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE booking_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    actor      TEXT NOT NULL,
    change     TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TRIGGER no_overlap_insert BEFORE INSERT ON bookings
  WHEN NEW.status IN (${BLOCKING})
  BEGIN
    SELECT RAISE(ABORT, 'UNIT_REQUIRED') WHERE NEW.unit_id IS NULL;
    SELECT RAISE(ABORT, 'BOOKING_OVERLAP') WHERE EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.unit_id = NEW.unit_id AND b.status IN (${BLOCKING})
        AND b.check_in < NEW.check_out AND NEW.check_in < b.check_out
    );
  END;

  CREATE TRIGGER no_overlap_update BEFORE UPDATE OF status, unit_id, check_in, check_out ON bookings
  WHEN NEW.status IN (${BLOCKING})
  BEGIN
    SELECT RAISE(ABORT, 'UNIT_REQUIRED') WHERE NEW.unit_id IS NULL;
    SELECT RAISE(ABORT, 'BOOKING_OVERLAP') WHERE EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id <> NEW.id AND b.unit_id = NEW.unit_id AND b.status IN (${BLOCKING})
        AND b.check_in < NEW.check_out AND NEW.check_in < b.check_out
    );
  END;
  `,
  // 2: remember which language the guest used on the website
  `ALTER TABLE bookings ADD COLUMN lang TEXT NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'am'));`,
  // 3: blocked dates (owner use, repairs …) and team accounts
  `
  ALTER TABLE bookings ADD COLUMN kind TEXT NOT NULL DEFAULT 'booking' CHECK (kind IN ('booking', 'block'));
  CREATE TABLE users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    username        TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name    TEXT NOT NULL,
    role            TEXT NOT NULL CHECK (role IN ('owner', 'staff')),
    password_hash   TEXT NOT NULL,
    active          INTEGER NOT NULL DEFAULT 1,
    session_version INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  `,
  // 4: how much the guest has paid so far (for receipts)
  `
  ALTER TABLE bookings ADD COLUMN paid_amount REAL;
  `,
  // 5: uploaded photos are kept in the database (works on hosts without a permanent disk, like Vercel)
  `
  CREATE TABLE photos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    place        TEXT NOT NULL,
    kind         TEXT NOT NULL,
    file         TEXT NOT NULL UNIQUE,
    content_type TEXT NOT NULL,
    data         BLOB NOT NULL,
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX photos_place ON photos (place, kind);
  `,
  // 6: small settings changed in the admin (e.g. the Telegram group for booking requests)
  `
  CREATE TABLE settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

                                                                                            

/**
 * Opens the database and brings its tables up to date.
 * With a Turso address it uses the online database; otherwise the local file.
 */
export async function openDatabase(cfg                     )              {
  const c = typeof cfg === 'string' ? { databasePath: cfg } : cfg;
  const db = c.tursoUrl ? openTurso(c.tursoUrl, c.tursoToken ?? '') : await openLocal(c.databasePath);
  await migrate(db);
  return db;
}

export const SCHEMA_VERSION = MIGRATIONS.length;

/**
 * Applies the steps above that this database has not had yet. The step number is
 * kept in the schema_meta table; if two copies of the website start at the same
 * moment, the one that loses simply sees the step already done.
 */
export async function migrate(db    )                {
  await db.run('CREATE TABLE IF NOT EXISTS schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL)');
  let row = await db.get                     ('SELECT version FROM schema_meta WHERE id = 1');
  if (!row) {
    // A local database made by an earlier version kept its step number in PRAGMA user_version.
    const legacy = db.kind === 'local' ? await db.get                          ('PRAGMA user_version') : null;
    await db.run('INSERT OR IGNORE INTO schema_meta (id, version) VALUES (1, ?)', [legacy?.user_version ?? 0]);
    row = await db.get                     ('SELECT version FROM schema_meta WHERE id = 1');
  }
  let version = Number(row .version);
  let attempts = 0;
  while (version < MIGRATIONS.length) {
    try {
      await db.script(`${MIGRATIONS[version]}\nUPDATE schema_meta SET version = ${version + 1} WHERE id = 1 AND version = ${version};`);
    } catch (err) {
      const now = Number((await db.get                     ('SELECT version FROM schema_meta WHERE id = 1')) .version);
      if (now > version) { version = now; continue; } // another copy did it
      if (++attempts >= 3) throw err;
      await new Promise((r) => setTimeout(r, 300 * attempts));
      continue;
    }
    version = Number((await db.get                     ('SELECT version FROM schema_meta WHERE id = 1')) .version);
  }
}
