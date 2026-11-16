// Tests the hosting set-up: one port serving both websites by address, the health
// check, and creating the first owner account with the one-time setup code.

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createServer, request, type Server } from 'node:http';
import { after, before, test } from 'node:test';

const SETUP_CODE = randomBytes(12).toString('base64url');
delete process.env.ADMIN_USERNAME;
delete process.env.ADMIN_PASSWORD_HASH;
process.env.SESSION_SECRET = randomBytes(32).toString('hex');
process.env.SETUP_CODE = SETUP_CODE;
process.env.ADMIN_HOST = 'admin.example.test';

const { createCombinedApp } = await import('../src/server.ts');
const { BookingStore } = await import('../src/db/bookings.ts');
const { freshStore } = await import('./helpers.ts');
const { settings } = await import('../src/lib/env.ts');

let server: Server;
let base = '';
const store = await freshStore();

before(async () => {
  server = createServer(createCombinedApp(store, settings.adminHost));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const a = server.address();
  base = `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}`;
});
after(() => server.close());

const ADMIN = { Host: 'admin.example.test' };
const SITE = { Host: 'www.example.test' };
// fetch() cannot set the Host header, so these use node:http directly.
interface Res { status: number; headers: { get(name: string): string | null }; text(): Promise<string> }
function send(method: string, path: string, headers: Record<string, string>, body?: string): Promise<Res> {
  return new Promise((resolve, reject) => {
    const u = new URL(base + path);
    const req = request({ host: u.hostname, port: u.port, path, method, headers: { ...headers, ...(body ? { 'Content-Length': String(Buffer.byteLength(body)) } : {}) } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({
          status: res.statusCode ?? 0,
          headers: { get: (n) => { const v = res.headers[n.toLowerCase()]; return v === undefined ? null : Array.isArray(v) ? v.join(', ') : String(v); } },
          text: async () => text,
        });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
const get = (path: string, headers: Record<string, string>, cookie = '') => send('GET', path, { ...headers, ...(cookie ? { Cookie: cookie } : {}) });
const post = (path: string, headers: Record<string, string>, data: Record<string, string>) =>
  send('POST', path, { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', Origin: `http://${headers.Host}` }, new URLSearchParams(data).toString());

test('one port: the admin answers only on its own address', async () => {
  assert.equal((await get('/admin', SITE)).status, 404, 'no admin on the public address');
  assert.equal((await get('/admin.js', SITE)).status, 404);
  assert.equal((await get('/', SITE)).status, 200, 'public homepage');
  const adminHome = await get('/', ADMIN);
  assert.equal(adminHome.status, 303);
  assert.equal(adminHome.headers.get('location'), '/admin');
  assert.match(await (await get('/robots.txt', ADMIN)).text(), /Disallow: \//);
});

test('health check works on both addresses', async () => {
  for (const h of [SITE, ADMIN]) {
    const r = await get('/healthz', h);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), 'ok');
  }
});

test('first owner: needs the setup code, then the setup page switches off', async () => {
  const start = await get('/admin', ADMIN);
  assert.equal(start.status, 303);
  assert.equal(start.headers.get('location'), '/admin/setup');
  assert.match(await (await get('/admin/setup', ADMIN)).text(), /Create the owner account/);

  const good = { code: SETUP_CODE, displayName: 'Owner', username: 'owner', password: 'a-long-password-1', password2: 'a-long-password-1' };
  assert.equal((await post('/admin/setup', ADMIN, { ...good, code: 'wrong-code-123456' })).status, 401, 'wrong code refused');
  assert.equal((await post('/admin/setup', ADMIN, { ...good, password2: 'different-password' })).status, 400, 'passwords must match');
  assert.equal((await post('/admin/setup', ADMIN, { ...good, password: 'short', password2: 'short' })).status, 400, 'short password refused');
  assert.equal((await post('/admin/setup', SITE, good)).status, 404, 'not on the public address');

  const ok = await post('/admin/setup', ADMIN, good);
  assert.equal(ok.status, 303);
  const cookie = (ok.headers.get('set-cookie') ?? '').split(';')[0];
  assert.ok(cookie.includes('='), 'signed in straight away');
  assert.match(await (await get('/admin', ADMIN, cookie)).text(), /Today/);

  // Now an owner exists: the setup page is gone, even with the right code.
  const again = await post('/admin/setup', ADMIN, { ...good, username: 'intruder' });
  assert.notEqual(again.status, 303);
  assert.equal((await get('/admin/setup', ADMIN)).headers.get('location'), '/admin');
  const login = await post('/admin/login', ADMIN, { username: 'owner', password: 'a-long-password-1' });
  assert.equal(login.status, 303, 'the new owner can sign in normally');
});

test('vercel: dist/ is an up-to-date plain-JavaScript copy of src/', async () => {
  const { readdirSync, readFileSync, statSync, existsSync } = await import('node:fs');
  const { stripTypeScriptTypes } = await import('node:module');
  const path = await import('node:path');
  const root = new URL('..', import.meta.url).pathname;
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : []; });
  const stale: string[] = [];
  for (const file of walk(path.join(root, 'src'))) {
    const rel = path.relative(path.join(root, 'src'), file);
    const out = path.join(root, 'dist', rel.replace(/\.ts$/, '.js'));
    const expected = stripTypeScriptTypes(readFileSync(file, 'utf8'), { mode: 'strip' })
      .replace(/((?:from|import)\s*\(?\s*['"])(\.{1,2}\/[^'"]+)\.ts(['"])/g, '$1$2.js$3');
    if (!existsSync(out) || !readFileSync(out, 'utf8').endsWith(expected)) stale.push(rel);
  }
  assert.deepEqual(stale, [], 'run `npm run build:vercel` after changing src/');
});
