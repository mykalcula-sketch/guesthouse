// Test helper: a fresh, empty database for each call.
// Run the tests with TEST_DB=turso to use the Turso stand-in (tests/hrana-mock.ts)
// instead of a local file — `npm test` runs both.

import { randomBytes } from 'node:crypto';
import { BookingStore } from '../src/db/bookings.ts';
import { openDatabase } from '../src/db/database.ts';
import { usePhotoDatabase } from '../src/lib/photos.ts';
import { startHranaMock, type HranaMock } from './hrana-mock.ts';

let mock: HranaMock | null = null;

export const useTurso = process.env.TEST_DB === 'turso';

export async function freshStore(): Promise<BookingStore> {
  if (useTurso) {
    mock ??= await startHranaMock();
    const db = await openDatabase({ databasePath: '', tursoUrl: mock.url, tursoToken: `test-${randomBytes(6).toString('hex')}` });
    usePhotoDatabase(db);
    return new BookingStore(db);
  }
  const db = await openDatabase(':memory:');
  usePhotoDatabase(db);
  return new BookingStore(db);
}

export async function stopMock(): Promise<void> {
  if (mock) await mock.close();
  mock = null;
}
