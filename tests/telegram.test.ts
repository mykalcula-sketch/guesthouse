// Telegram: booking requests go to the chosen group; the owner picks the group in
// the admin; a Telegram outage never stops a booking. Telegram itself is replaced
// by a fake, so no real messages are sent.

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { after, before, test } from 'node:test';
import { hashPassword } from '../src/auth/password.ts';

const PASSWORD = randomBytes(12).toString('base64url');
process.env.ADMIN_USERNAME = 'family';
process.env.ADMIN_PASSWORD_HASH = hashPassword(PASSWORD);
process.env.SESSION_SECRET = randomBytes(32).toString('hex');
process.env.TELEGRAM_BOT_TOKEN = '123456789:' + 'A'.repeat(35);
process.env.ADMIN_HOST = 'admin.example.test';
delete process.env.TELEGRAM_CHAT_ID;

const { createAdminApp, createSiteApp } = await import('../src/server.ts');
const { setTelegramFetch } = await import('../src/lib/telegram.ts');
const { freshStore } = await import('./helpers.ts');

// ---- fake Telegram
interface Sent { method: string; body: Record<string, unknown> }
const sent: Sent[] = [];
let telegramDown = false;
setTelegramFetch((async (input: string | URL | Request, init?: RequestInit) => {
  const method = String(input).split('/').pop() ?? '';
  const body = JSON.parse(String(init?.body ?? '{}'));
  if (telegramDown) throw new Error('network down');
  sent.push({ method, body });
  const result = method === 'getUpdates'
    ? [{ my_chat_member: { chat: { id: -100123456, title: 'Guest House Team', type: 'supergroup' } } }]
    : { message_id: sent.length };
  return new Response(JSON.stringify({ ok: true, result }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}) as typeof fetch);

let admin: Server, site: Server, A = '', S = '';
const store = await freshStore();
before(async () => {
  admin = createServer(createAdminApp(store));
  site = createServer(createSiteApp(store));
  await new Promise<void>((r) => admin.listen(0, '127.0.0.1', r));
  await new Promise<void>((r) => site.listen(0, '127.0.0.1', r));
  A = `http://127.0.0.1:${(admin.address() as { port: number }).port}`;
  S = `http://127.0.0.1:${(site.address() as { port: number }).port}`;
});
after(() => { admin.close(); site.close(); setTelegramFetch(null); });

const post = (path: string, data: Record<string, string>, cookie = '') =>
  fetch(A + path, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie }, body: new URLSearchParams(data).toString() });

async function login(): Promise<{ cookie: string; csrf: string }> {
  const res = await post('/admin/login', { username: 'family', password: PASSWORD });
  const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0];
  const page = await (await fetch(A + '/admin/telegram', { headers: { Cookie: cookie } })).text();
  return { cookie, csrf: /name="csrf" value="([^"]+)"/.exec(page)?.[1] ?? '' };
}

const day = (n: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const request = (name: string) => fetch(S + '/api/booking-requests', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ fullName: name, phone: '+251911360572', checkIn: day(10), checkOut: day(70), guests: 2, unitId: 'unit-01', contactMethod: 'phone', message: 'Arriving <late> & tired' }),
});

test('owner finds the group, connects it and sends a test message', async () => {
  const { cookie, csrf } = await login();
  const found = await (await post('/admin/telegram/find', { csrf }, cookie)).text();
  assert.match(found, /Guest House Team/);
  const use = await post('/admin/telegram/use', { csrf, chatId: '-100123456', title: 'Guest House Team' }, cookie);
  assert.equal(use.status, 303);
  assert.equal(sent.at(-1)?.body.chat_id, '-100123456', 'a "connected" message is sent');
  const test = await post('/admin/telegram/test', { csrf }, cookie);
  assert.equal(test.status, 303);
  const page = await (await fetch(A + '/admin/telegram', { headers: { Cookie: cookie } })).text();
  assert.match(page, /Sends to[\s\S]*Guest House Team/);
});

test('a website booking request is sent to the group, safely escaped, with an admin button', async () => {
  const before = sent.length;
  const res = await request('Selam <b>Bekele</b>');
  assert.equal(res.status, 201);
  const msg = sent.slice(before).find((m) => m.method === 'sendMessage');
  assert.ok(msg, 'message sent');
  const text = String(msg!.body.text);
  assert.equal(msg!.body.chat_id, '-100123456');
  assert.match(text, /New booking request/);
  assert.match(text, /Selam &lt;b&gt;Bekele&lt;\/b&gt;/, 'guest text is escaped');
  assert.match(text, /Arriving &lt;late&gt; &amp; tired/);
  assert.match(text, /\+251911360572/);
  assert.match(text, /Bole Bulbula/);
  assert.match(text, /200,000 ETB/, 'estimate for two months');
  const button = JSON.stringify(msg!.body.reply_markup);
  assert.match(button, /https:\/\/admin\.example\.test\/admin\/bookings\/\d+/);
});

test('if Telegram is down, the booking is still saved and the guest gets a reference', async () => {
  telegramDown = true;
  const res = await request('Abebe Kebede');
  telegramDown = false;
  assert.equal(res.status, 201);
  assert.match((await res.json()).reference, /^REQ-/);
});

test('only owners can open the Telegram page, and every action needs the security token', async () => {
  assert.notEqual((await fetch(A + '/admin/telegram', { redirect: 'manual' })).status, 200);
  const { cookie } = await login();
  assert.equal((await post('/admin/telegram/stop', {}, cookie)).status, 403, 'no CSRF token → refused');
});
