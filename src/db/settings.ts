// Small key → value settings kept in the database (e.g. which Telegram group gets
// booking requests), so the owner can change them in the admin without touching
// the hosting settings.

import type { Db } from './client.ts';

export class SettingsStore {
  readonly db: Db;
  constructor(db: Db) {
    this.db = db;
  }

  async get(key: string): Promise<string | null> {
    const row = await this.db.get<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
    return row ? row.value : null;
  }

  async set(key: string, value: string | null): Promise<void> {
    if (value === null) await this.db.run('DELETE FROM settings WHERE key = ?', [key]);
    else await this.db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [key, value]);
  }
}
