// Generated from src/db/settings.ts by npm run build:vercel — edit the file in src/, not this one.
// Small key → value settings kept in the database (e.g. which Telegram group gets
// booking requests), so the owner can change them in the admin without touching
// the hosting settings.

                                      

export class SettingsStore {
           db    ;
  constructor(db    ) {
    this.db = db;
  }

  async get(key        )                         {
    const row = await this.db.get                   ('SELECT value FROM settings WHERE key = ?', [key]);
    return row ? row.value : null;
  }

  async set(key        , value               )                {
    if (value === null) await this.db.run('DELETE FROM settings WHERE key = ?', [key]);
    else await this.db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [key, value]);
  }
}
