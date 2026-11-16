// Tests the admin login and that every admin action is protected on the server.
// Uses a temporary in-memory database and a throwaway password.

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { after, before, test } from 'node:test';
import { hashPassword } from '../src/auth/password.ts';
import { createSessionToken, verifySessionToken } from '../src/auth/session.ts';

const PASSWORD = randomBytes(12).toString('base64url');
process.env.ADMIN_USERNAME = 'family';
process.env.ADMIN_PASSWORD_HASH = hashPassword(PASSWORD);
process.env.SESSION_SECRET = randomBytes(32).toString('hex');

const { createAdminApp, createSiteApp } = await import('../src/server.ts');
const { BookingStore } = await import('../src/db/bookings.ts');
const { freshStore, useTurso } = await import('./helpers.ts');

let server: Server;
let siteServer: Server;
let base = ''; // the separate admin website
let site = ''; // the public website
const store = await freshStore();

before(async () => {
  server = createServer(createAdminApp(store));
  siteServer = createServer(createSiteApp(store));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  await new Promise<void>((r) => siteServer.listen(0, '127.0.0.1', r));
  const a = server.address();
  const b = siteServer.address();
  base = `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}`;
  site = `http://127.0.0.1:${typeof b === 'object' && b ? b.port : 0}`;
});
after(() => { server.close(); siteServer.close(); });

test('the public website has no admin pages; the admin site does', async () => {
  assert.equal((await fetch(site + '/admin')).status, 404);
  assert.equal((await fetch(site + '/admin/login', { method: 'POST' })).status, 404);
  assert.equal((await fetch(site + '/admin.js')).status, 404);
  assert.ok(!(await (await fetch(site + '/')).text()).includes('/admin'), 'no link to the admin on the public page');
  const home = await fetch(base + '/', { redirect: 'manual' });
  assert.equal(home.status, 303);
  assert.equal(home.headers.get('location'), '/admin');
  assert.equal((await fetch(base + '/admin.js')).status, 200);
  assert.match(await (await fetch(base + '/robots.txt')).text(), /Disallow: \//);
});

const form = (data: Record<string, string>) => new URLSearchParams(data).toString();
const post = (path: string, data: Record<string, string>, cookie = '', origin?: string) =>
  fetch(base + path, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie, ...(origin ? { Origin: origin } : {}) },
    body: form(data),
  });

async function login(): Promise<{ cookie: string; csrf: string }> {
  const res = await post('/admin/login', { username: 'family', password: PASSWORD });
  assert.equal(res.status, 303);
  const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0];
  assert.match(res.headers.get('set-cookie') ?? '', /HttpOnly; SameSite=Strict/);
  const page = await (await fetch(base + '/admin', { headers: { Cookie: cookie } })).text();
  const csrf = /name="csrf" value="([^"]+)"/.exec(page)?.[1] ?? '';
  assert.ok(csrf);
  return { cookie, csrf };
}

test('password hashes are salted and verifiable', async () => {
  const { verifyPassword } = await import('../src/auth/password.ts');
  const h1 = hashPassword('correct horse battery');
  const h2 = hashPassword('correct horse battery');
  assert.notEqual(h1, h2);
  assert.ok(!h1.includes('correct'));
  assert.ok(verifyPassword('correct horse battery', h1));
  assert.ok(!verifyPassword('wrong password here', h1));
  assert.throws(() => hashPassword('short'));
});

test('session tokens cannot be forged or reused after expiry', () => {
  const secret = 'x'.repeat(40);
  const token = createSessionToken('family', secret, 1_000);
  assert.equal(verifySessionToken(token, secret, 2_000), 'family');
  assert.equal(verifySessionToken(token, secret, 1_000 + 13 * 3600_000), null, 'expired');
  assert.equal(verifySessionToken(token, 'y'.repeat(40), 2_000), null, 'wrong secret');
  assert.equal(verifySessionToken(token.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), secret, 2_000), null, 'tampered');
});

test('booking data is not visible without signing in', async () => {
  const id = (await store.createRequest(
    { fullName: 'Secret Guest', email: null, phone: '+251911000000', country: null, message: null, contactMethod: 'phone', checkIn: '2031-01-01', checkOut: '2031-01-03', guests: 1, unitId: 'unit-01' },
    null,
  )).booking.id;
  const list = await fetch(base + '/admin');
  assert.equal(list.status, 200);
  assert.ok(!(await list.text()).includes('Secret Guest'));
  const detail = await fetch(`${base}/admin/bookings/${id}`, { redirect: 'manual' });
  assert.equal(detail.status, 303);
  const upd = await post(`/admin/bookings/${id}/update`, { status: 'CONFIRMED' });
  assert.equal(upd.status, 401);
  assert.equal((await store.get(id))!.status, 'NEW');
  const fake = await fetch(base + '/admin', { headers: { Cookie: 'gh_admin=family.9999999999999.x.fake' } });
  assert.ok(!(await fake.text()).includes('Secret Guest'));
});

test('wrong password is refused', async () => {
  const res = await post('/admin/login', { username: 'family', password: 'not-the-password' });
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('signed-in admin can manage a booking; CSRF and cross-site posts are blocked', async () => {
  const { cookie, csrf } = await login();
  const id = (await store.createRequest(
    { fullName: 'Abebe', email: null, phone: '+251911000001', country: 'Ethiopia', message: null, contactMethod: 'whatsapp', checkIn: '2031-05-01', checkOut: '2031-05-04', guests: 2, unitId: 'unit-02' },
    null,
  )).booking.id;

  const page = await (await fetch(base + '/admin', { headers: { Cookie: cookie } })).text();
  assert.ok(page.includes('Abebe'));

  assert.equal((await post(`/admin/bookings/${id}/update`, { status: 'CONFIRMED' }, cookie)).status, 403, 'missing CSRF token');
  assert.equal((await post(`/admin/bookings/${id}/update`, { status: 'CONFIRMED', csrf }, cookie, 'https://evil.example')).status, 403, 'cross-site');

  const ok = await post(`/admin/bookings/${id}/update`, { status: 'CONFIRMED', paymentStatus: 'PARTIALLY_PAID', csrf }, cookie);
  assert.equal(ok.status, 303);
  assert.equal((await store.get(id))!.status, 'CONFIRMED');
  assert.equal((await store.get(id))!.paymentStatus, 'PARTIALLY_PAID');

  const note = await post(`/admin/bookings/${id}/notes`, { body: 'Deposit received in cash', csrf }, cookie);
  assert.equal(note.status, 303);
  assert.equal((await store.notes(id))[0].body, 'Deposit received in cash');

  // A second request overlapping the confirmed stay cannot be confirmed.
  const other = await store.db.run(`INSERT INTO bookings (reference, full_name, phone, requested_unit_id, unit_id, check_in, check_out, guests, contact_method)
    VALUES ('REQ-TEST01', 'Other', '+251911000002', 'unit-02', 'unit-02', '2031-05-03', '2031-05-06', 1, 'phone')`);
  const clash = await post(`/admin/bookings/${Number(other.lastId)}/update`, { status: 'CONFIRMED', csrf }, cookie);
  assert.equal(clash.status, 409);
  assert.match(await clash.text(), /already has a confirmed booking/);

  // Logout ends the session cookie.
  const out = await post('/admin/logout', { csrf }, cookie);
  assert.match(out.headers.get('set-cookie') ?? '', /Max-Age=0/);
});

test('photo upload requires login + CSRF token, accepts only images, and fills a named photo space', async () => {
  const { listPhotos, deletePhoto, refreshPhotos } = await import('../src/lib/photos.ts');
  const { cookie, csrf } = await login();
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]);
  const up = (headers: Record<string, string>, body: Buffer, kind = 'bedroom') =>
    fetch(`${base}/admin/photos/unit-02/${kind}/upload`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', ...headers }, body });
  assert.equal((await up({}, jpg)).status, 401, 'not signed in');
  assert.equal((await up({ Cookie: cookie }, jpg)).status, 403, 'missing CSRF');
  assert.equal((await up({ Cookie: cookie, 'X-CSRF-Token': csrf }, Buffer.from('<svg></svg>'))).status, 400, 'not an image');
  assert.equal((await up({ Cookie: cookie, 'X-CSRF-Token': csrf }, jpg, 'garage')).status, 404, 'unknown photo space');
  const ok = await up({ Cookie: cookie, 'X-CSRF-Token': csrf }, jpg);
  assert.equal(ok.status, 201);
  const again = await up({ Cookie: cookie, 'X-CSRF-Token': csrf }, jpg);
  assert.equal(again.status, 201);
  await refreshPhotos(true);
  const photos = listPhotos('unit-02');
  assert.equal(photos.filter((p) => p.kind === 'bedroom').length, 1, 'uploading again replaces the photo');
  const page = await (await fetch(site + '/')).text();
  assert.ok(page.includes(photos[0].src), 'photo shown on website');
  const del = await post('/admin/photos/unit-02/bedroom/delete', { csrf }, cookie);
  assert.equal(del.status, 303);
  await refreshPhotos(true);
  assert.equal(listPhotos('unit-02').length, 0);
  await assert.rejects(() => deletePhoto('../../..', 'bedroom'));
  // the photo itself is served from the database, cached for a long time
  const served = await fetch(site + photos[0].src);
  assert.equal(served.status, 404, 'deleted photo is gone');
});

test('calendar shows bookings; blocked dates stop overlapping confirmations', async () => {
  const { cookie, csrf } = await login();
  const blk = await post('/admin/calendar/block', { csrf, unitId: 'unit-03', from: '2027-08-10', to: '2027-08-12', reason: 'Painting' }, cookie);
  assert.equal(blk.status, 303);
  const cal = await (await fetch(`${base}/admin/calendar?month=2027-08`, { headers: { Cookie: cookie } })).text();
  assert.match(cal, /Blocked: Painting/);
  const req = (await store.createRequest(
    { fullName: 'Late Guest', email: null, phone: '+251911000003', country: null, message: null, contactMethod: 'phone', checkIn: '2027-08-12', checkOut: '2027-08-14', guests: 1, unitId: null },
    null,
  )).booking.id;
  const clash = await post(`/admin/bookings/${req}/update`, { csrf, status: 'CONFIRMED', unitId: 'unit-03' }, cookie);
  assert.equal(clash.status, 409, 'the 12th is still blocked (last blocked night)');
  const moved = await post(`/admin/bookings/${req}/update`, { csrf, status: 'CONFIRMED', unitId: 'unit-03', checkIn: '2027-08-13', checkOut: '2027-08-15', guests: '1' }, cookie);
  assert.equal(moved.status, 303, 'free from the 13th');
  const avail = await (await fetch(`${site}/api/availability`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checkIn: '2027-08-10', checkOut: '2027-08-11', guests: 1, unitId: 'unit-03' }) })).json() as { units: { status: string }[] };
  assert.equal(avail.units[0].status, 'booked', 'blocked dates show as unavailable to guests');
});

test('team can add a booking by hand, including one that already started', async () => {
  const { cookie, csrf } = await login();
  const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  const shift = (n: number) => { const x = new Date(Date.parse(today + 'T00:00:00Z') + n * 86400000); return x.toISOString().slice(0, 10); };
  const res = await post('/admin/bookings/new', { csrf, fullName: 'Walk-in Guest', phone: '+251911009988', unitId: 'unit-01', checkIn: shift(-2), checkOut: shift(3), guests: '3', contactMethod: 'phone', status: 'CHECKED_IN', paymentStatus: 'PAID' }, cookie);
  assert.equal(res.status, 303, 'saved');
  const todayPage = await (await fetch(`${base}/admin`, { headers: { Cookie: cookie } })).text();
  assert.match(todayPage, /Occupied tonight/);
  assert.match(todayPage, /Walk-in Guest/);
});

test('team accounts: owner adds staff; staff can work but cannot manage the team', async () => {
  const owner = await login();
  const add = await post('/admin/team', { csrf: owner.csrf, displayName: 'Hanna', username: 'hanna', role: 'staff', password: 'a-long-staff-password' }, owner.cookie);
  assert.equal(add.status, 303);
  const res = await post('/admin/login', { username: 'hanna', password: 'a-long-staff-password' });
  assert.equal(res.status, 303);
  const staffCookie = (res.headers.get('set-cookie') ?? '').split(';')[0];
  assert.equal((await fetch(`${base}/admin/calendar`, { headers: { Cookie: staffCookie } })).status, 200);
  assert.equal((await fetch(`${base}/admin/team`, { headers: { Cookie: staffCookie } })).status, 403, 'staff cannot open Team');
  const staffPage = await (await fetch(`${base}/admin`, { headers: { Cookie: staffCookie } })).text();
  const staffCsrf = /name="csrf" value="([^"]+)"/.exec(staffPage)![1];
  assert.equal((await post('/admin/team', { csrf: staffCsrf, displayName: 'X', username: 'xxxx', role: 'owner', password: 'another-long-password' }, staffCookie)).status, 403);
  // Owner switches Hanna off: her session stops working immediately.
  const { UserStore } = await import('../src/db/users.ts');
  const hanna = (await new UserStore(store.db).list()).find((u) => u.username === 'hanna')!;
  assert.equal((await post(`/admin/team/${hanna.id}/active`, { csrf: owner.csrf, active: '0' }, owner.cookie)).status, 303);
  const after = await fetch(`${base}/admin/calendar`, { headers: { Cookie: staffCookie }, redirect: 'manual' });
  assert.equal(after.status, 303, 'switched-off account is signed out');
  assert.equal((await post('/admin/login', { username: 'hanna', password: 'a-long-staff-password' })).status, 401);
});

test('login is rate limited', async () => {
  let last = 0;
  for (let i = 0; i < 7; i++) last = (await post('/admin/login', { username: 'x', password: 'y' })).status;
  assert.equal(last, 429);
});
