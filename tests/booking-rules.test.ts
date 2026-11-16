// Tests for date rules, validation and the database's double-booking protection.
// Run with: npm test

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { business } from '../src/config/business.ts';
import { BookingError, BookingStore } from '../src/db/bookings.ts';
import { freshStore } from './helpers.ts';
import { whatsappLink } from '../src/lib/contact.ts';
import { nightsBetween, parseDate, rangesOverlap } from '../src/lib/dates.ts';
import { configuredRates, headlineRates } from '../src/lib/pricing.ts';
import { validateBookingRequest, type BookingRequestInput } from '../src/lib/validation.ts';
import type { UnitConfig } from '../src/config/types.ts';

const rules = { units: business.units, today: '2030-01-01', minimumNights: null };
const base = { fullName: 'Test Guest', phone: '+251 91 123 4567', checkIn: '2030-02-01', checkOut: '2030-02-05', guests: 2, unitId: 'unit-01', contactMethod: 'whatsapp' };

function input(over: Partial<BookingRequestInput> = {}): BookingRequestInput {
  const r = validateBookingRequest({ ...base, ...over }, rules);
  assert.ok(r.ok, JSON.stringify(!r.ok && r.errors));
  return r.data;
}

test('dates: invalid calendar dates are rejected', () => {
  assert.equal(parseDate('2030-02-30'), null);
  assert.equal(parseDate('2030-13-01'), null);
  assert.equal(parseDate('01/02/2030'), null);
  assert.notEqual(parseDate('2028-02-29'), null); // leap year
  assert.equal(nightsBetween('2030-01-30', '2030-02-02'), 3);
});

test('dates: same-day turnover is not an overlap (hotel convention)', () => {
  assert.equal(rangesOverlap('2030-02-01', '2030-02-05', '2030-02-05', '2030-02-08'), false);
  assert.equal(rangesOverlap('2030-02-01', '2030-02-05', '2030-02-04', '2030-02-08'), true);
  assert.equal(rangesOverlap('2030-02-01', '2030-02-10', '2030-02-03', '2030-02-04'), true);
});

test('validation: rejects bad input', () => {
  const bad = (over: Record<string, unknown>) => {
    const r = validateBookingRequest({ ...base, ...over }, rules);
    assert.equal(r.ok, false);
    return (r as { errors: Record<string, string> }).errors;
  };
  assert.ok(bad({ checkOut: '2030-02-01' }).checkOut, 'checkout equal to checkin');
  assert.ok(bad({ checkOut: '2030-01-20' }).checkOut, 'checkout before checkin');
  assert.ok(bad({ checkIn: '2029-12-31' }).checkIn, 'past date');
  assert.ok(bad({ guests: 0 }).guests);
  assert.ok(bad({ guests: -3 }).guests);
  assert.ok(bad({ guests: '2.5' }).guests);
  assert.ok(bad({ email: 'nope' }).email);
  assert.ok(bad({ contactMethod: 'email', email: '' }).email, 'email required when chosen');
  assert.ok(bad({ phone: '0911234567' }).phone, 'phone needs country code');
  assert.ok(bad({ fullName: ' ' }).fullName);
  assert.ok(bad({ unitId: 'unit-99' }).unitId);
});

test('validation: accepts a correct request and normalises phone', () => {
  const d = input({ email: 'Guest@Example.com' } as never);
  assert.equal(d.phone, '+251911234567');
  assert.equal(d.email, 'guest@example.com');
  const any = validateBookingRequest({ ...base, unitId: 'any' }, rules);
  assert.ok(any.ok && any.data.unitId === null);
});

test('whatsapp: link only for valid international numbers, message encoded', () => {
  assert.equal(whatsappLink(null), null);
  assert.equal(whatsappLink('0911234567'), null);
  assert.equal(whatsappLink('+251 91 123 4567', 'Hi & hello'), 'https://wa.me/251911234567?text=Hi%20%26%20hello');
});

test('pricing: nothing shown unless configured; no conversion or ×30 assumption', () => {
  const unit = { ...business.units[0], prices: {} } as UnitConfig;
  assert.deepEqual(configuredRates(unit), []);
  const priced = { ...unit, prices: { ETB: { nightly: 3000, weekly: null, monthly: 60000 } } } as UnitConfig;
  assert.deepEqual(configuredRates(priced).map((r) => `${r.period}:${r.amount}`), ['nightly:3000', 'monthly:60000']);
  assert.equal(headlineRates(priced).length, 1);
});

test('database: pending requests never block; confirmed bookings cannot overlap', async () => {
  const store = await freshStore();
  const a = (await store.createRequest(input(), null)).booking;
  const b = (await store.createRequest(input({ checkIn: '2030-02-03', checkOut: '2030-02-07' }), null)).booking;
  assert.equal(a.status, 'NEW');
  assert.equal((await store.blockedUnitIds('2030-02-01', '2030-02-05')).size, 0, 'pending requests do not block');

  await store.update(a.id, { status: 'CONFIRMED' }, 'test');
  assert.ok((await store.blockedUnitIds('2030-02-02', '2030-02-03')).has('unit-01'));
  await assert.rejects(() => store.update(b.id, { status: 'CONFIRMED' }, 'test'), (e: unknown) => e instanceof BookingError && e.code === 'BOOKING_OVERLAP');
  assert.equal((await store.get(b.id))!.status, 'NEW', 'failed confirm leaves request unchanged');

  // New website request for a confirmed unit/date is refused.
  await assert.rejects(() => store.createRequest(input({ checkIn: '2030-02-04', checkOut: '2030-02-06' }), null), (e: unknown) => e instanceof BookingError && e.code === 'UNIT_UNAVAILABLE');

  // Same-day turnover is allowed.
  const c = (await store.createRequest(input({ checkIn: '2030-02-05', checkOut: '2030-02-09' }), null)).booking;
  assert.equal((await store.update(c.id, { status: 'CONFIRMED' }, 'test')).status, 'CONFIRMED');

  // Other units are independent.
  const d = (await store.createRequest(input({ unitId: 'unit-02' }), null)).booking;
  assert.equal((await store.update(d.id, { status: 'CONFIRMED' }, 'test')).status, 'CONFIRMED');

  // Cancelling frees the dates (B still clashes with C until C is cancelled too).
  await store.update(a.id, { status: 'CANCELLED' }, 'test');
  await assert.rejects(() => store.update(b.id, { status: 'CONFIRMED' }, 'test'), /overlaps/);
  await store.update(c.id, { status: 'CANCELLED' }, 'test');
  assert.equal((await store.update(b.id, { status: 'CONFIRMED' }, 'test')).status, 'CONFIRMED');
});

test('database: two people confirming overlapping stays at the same moment — only one succeeds', async () => {
  const store = await freshStore();
  assert.equal(store.db.kind, process.env.TEST_DB === 'turso' ? 'turso' : 'local');
  const a = (await store.createRequest(input(), null)).booking;
  const b = (await store.createRequest(input({ checkIn: '2030-02-02', checkOut: '2030-02-06' }), null)).booking;
  const results = await Promise.allSettled([
    store.update(a.id, { status: 'CONFIRMED' }, 'person 1'),
    store.update(b.id, { status: 'CONFIRMED' }, 'person 2'),
  ]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1, 'exactly one confirmed');
  const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
  assert.ok(failed.reason instanceof BookingError && failed.reason.code === 'BOOKING_OVERLAP');
  const confirmed = (await store.list('upcoming', '2000-01-01')).length;
  assert.equal(confirmed, 1);
});

test('database: the constraint holds even for direct SQL writes', async () => {
  const store = await freshStore();
  await store.createManual(input(), 'CONFIRMED', 'PAID', 'test');
  await assert.rejects(() => store.createManual(input({ checkIn: '2030-02-04', checkOut: '2030-02-10' }), 'CHECKED_IN', 'UNPAID', 'test'), /overlaps/);
  await assert.rejects(
    () => store.db.run(`INSERT INTO bookings (reference, full_name, phone, unit_id, check_in, check_out, guests, contact_method, status)
      VALUES ('X1', 'x', '+251911111111', 'unit-01', '2030-02-02', '2030-02-03', 1, 'phone', 'CONFIRMED')`),
    /BOOKING_OVERLAP/,
  );
  await assert.rejects(
    () => store.db.run(`INSERT INTO bookings (reference, full_name, phone, unit_id, check_in, check_out, guests, contact_method, status)
      VALUES ('X2', 'x', '+251911111111', 'unit-01', '2030-03-05', '2030-03-01', 1, 'phone', 'NEW')`),
    /CHECK constraint/,
  );
});

test('database: confirming requires a specific unit', async () => {
  const store = await freshStore();
  const r = (await store.createRequest(input({ unitId: null }), null)).booking;
  await assert.rejects(() => store.update(r.id, { status: 'CONFIRMED' }, 'test'), (e: unknown) => e instanceof BookingError && e.code === 'UNIT_REQUIRED');
  assert.equal((await store.update(r.id, { status: 'CONFIRMED', unitId: 'unit-03' }, 'test')).unitId, 'unit-03');
});

test('database: idempotency key prevents duplicate requests; payment kept separate', async () => {
  const store = await freshStore();
  const one = await store.createRequest(input(), 'key-12345678');
  const two = await store.createRequest(input(), 'key-12345678');
  assert.equal(one.booking.id, two.booking.id);
  assert.equal(two.duplicate, true);
  const updated = await store.update(one.booking.id, { paymentStatus: 'PARTIALLY_PAID' }, 'test');
  assert.equal(updated.status, 'NEW');
  assert.equal(updated.paymentStatus, 'PARTIALLY_PAID');
  assert.ok((await store.history(one.booking.id)).some((h) => h.change.includes('PARTIALLY_PAID')));
});

test('amharic: errors and durations are translated; every key exists in both languages', async () => {
  const { en } = await import('../src/i18n/en.ts');
  const { am } = await import('../src/i18n/am.ts');
  const { describeDurationIn } = await import('../src/i18n/index.ts');
  const keys = (o: object, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
  assert.deepEqual(keys(am).sort(), keys(en).sort());
  const r = validateBookingRequest({ ...base, checkOut: '2030-02-01' }, { ...rules, lang: 'am' });
  assert.equal(r.ok, false);
  assert.equal((r as { errors: Record<string, string> }).errors.checkOut, am.errors.checkOutAfter);
  assert.equal(describeDurationIn(am, 35), '35 ሌሊቶች (ወደ 1 ወር ገደማ)');
  assert.equal(describeDurationIn(en, 9), '9 nights (1 week + 2 nights)');
});

test('photos: only real JPG/PNG/WebP files are accepted', async () => {
  const { detectImageType } = await import('../src/lib/photos.ts');
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])), 'jpg');
  assert.equal(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'png');
  assert.equal(detectImageType(Buffer.from('RIFF0000WEBPVP8 ')), 'webp');
  assert.equal(detectImageType(Buffer.from('<svg onload=alert(1)>')), null);
  assert.equal(detectImageType(Buffer.from('%PDF-1.7')), null);
});

test('admin: every admin text has an Amharic version', async () => {
  const { readFileSync } = await import('node:fs');
  const { AM } = await import('../src/views/admin/am.ts');
  const { STATUS_LABELS, PAYMENT_LABELS } = await import('../src/views/admin/admin.ts');
  const { PHOTO_KIND_LABELS } = await import('../src/lib/photos.ts');
  const src = readFileSync(new URL('../src/views/admin/admin.ts', import.meta.url), 'utf8');
  const keys = [...src.matchAll(/L\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const all = [...keys, ...Object.values(STATUS_LABELS), ...Object.values(PAYMENT_LABELS), ...Object.values(PHOTO_KIND_LABELS)];
  const missing = [...new Set(all)].filter((k) => !(k in AM));
  assert.deepEqual(missing, []);
});

test('pricing: monthly price and stay estimate', async () => {
  const { estimateStay, monthlyEtb } = await import('../src/lib/pricing.ts');
  assert.equal(monthlyEtb(business.units[0]), 100000);
  assert.equal(monthlyEtb(business.units[1]), 70000);
  assert.equal(estimateStay(100000, 10), null, 'short stays are quoted by the host');
  assert.equal(estimateStay(100000, 30), 100000);
  assert.equal(estimateStay(70000, 28), 70000, 'four weeks counts as one month');
  assert.equal(estimateStay(70000, 45), 105000);
});
