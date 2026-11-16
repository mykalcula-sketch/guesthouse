// Generated from src/server.ts by npm run build:vercel — edit the file in src/, not this one.
// Two separate websites from one project:
//   • the PUBLIC website (guests)        — default port 3000, no admin pages at all
//   • the ADMIN website (your team only) — default port 3001, its own address
// Both read and write the same booking database and photo folder, so a request
// sent on the public website appears in the admin immediately.
//
//   npm start            → runs both (production). With ADMIN_HOST set, both run on ONE
//                          port and the admin answers only on that address — the easy
//                          setup for hosting platforms such as Render or Railway.
//   npm run start:site   → public website only
//   npm run start:admin  → admin website only
//   npm run dev          → both, restarting when files change

import { createServer,                                           } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { business } from './config/business.js';
import { BookingStore } from './db/bookings.js';
import { UserStore } from './db/users.js';
import { openDatabase } from './db/database.js';
import { adminConfigProblems, settings } from './lib/env.js';
import { setupChecklist } from './lib/setup.js';
import { readPhoto, refreshPhotos, UPLOAD_PATH, usePhotoDatabase } from './lib/photos.js';
import { BodyError, redirect, securityHeaders, sendHtml, sendJson, serveStatic } from './http.js';
import { handleAdmin } from './routes/admin.js';
import { handlePublic } from './routes/public.js';
import { renderNotFound } from './views/layout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const ADMIN_PUBLIC_DIR = path.join(ROOT, 'admin-public');

function clientIp(req                 )         {
  if (settings.trustProxy) {
    const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

                                                                                                  

/** Shared error handling for both websites. */
function wrap(handler         ) {
  return async function (req                 , res                )                {
    securityHeaders(res, settings.isProduction);
    const url = new URL(req.url ?? '/', 'http://localhost');
    try {
      await handler(req, res, url, clientIp(req));
    } catch (err) {
      if (err instanceof BodyError) {
        if (url.pathname.startsWith('/api/') || url.pathname.endsWith('/upload')) return sendJson(res, err.status, { message: err.message });
        return sendHtml(res, err.status, `<!doctype html><p>${err.status}: request rejected.</p>`);
      }
      console.error(`[error] ${req.method} ${url.pathname}`, err);
      if (res.headersSent) return void res.end();
      if (url.pathname.startsWith('/api/')) return sendJson(res, 500, { message: 'Something went wrong on our side. Please try again, or contact us directly.' });
      sendHtml(res, 500, '<!doctype html><title>Error</title><p>Something went wrong. Please try again.</p>');
    }
  };
}

function isGet(req                 )          {
  return req.method === 'GET' || req.method === 'HEAD';
}

/** Opens the database (local file, or Turso online when TURSO_DATABASE_URL is set). */
export async function openStore()                        {
  const db = await openDatabase({ databasePath: settings.databasePath, tursoUrl: settings.tursoUrl, tursoToken: settings.tursoToken });
  usePhotoDatabase(db);
  return new BookingStore(db);
}

/** "/healthz" — lets the hosting platform check that the website and database work. */
async function health(store              , req                 , res                , url     )                   {
  if (!isGet(req) || url.pathname !== '/healthz') return false;
  try {
    await store.db.get('SELECT 1 AS ok');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('ok');
  } catch {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('database unavailable');
  }
  return true;
}

/** Uploaded photos (kept in the database). The file name changes on every upload, so they can be cached for a year. */
async function servePhoto(req                 , res                , url     )                   {
  if (!isGet(req) || !url.pathname.startsWith(UPLOAD_PATH)) return false;
  const photo = await readPhoto(decodeURIComponent(url.pathname.slice(UPLOAD_PATH.length)));
  if (!photo) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return true;
  }
  res.writeHead(200, { 'Content-Type': photo.contentType, 'Content-Length': String(photo.data.length), 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' });
  res.end(req.method === 'HEAD' ? undefined : photo.data);
  return true;
}

/** The address the visitor typed (without port), e.g. "admin.yourguesthouse.com". */
function hostOf(req                 )         {
  const fwd = settings.trustProxy ? String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim() : '';
  return (fwd || String(req.headers.host ?? '')).toLowerCase().replace(/:\d+$/, '');
}

/**
 * One port, two websites: requests for ADMIN_HOST go to the admin website, everything
 * else to the public website (which has no admin pages at all).
 */
export function createCombinedApp(store              , adminHost        ) {
  const site = createSiteApp(store);
  const admin = createAdminApp(store);
  return (req                 , res                ) => (hostOf(req) === adminHost ? admin(req, res) : site(req, res));
}

/** The public website for guests. It has no admin pages. */
export function createSiteApp(store              ) {
  const notFound = (url     ) => renderNotFound(url.pathname.startsWith('/am/') ? 'am' : 'en');
  return wrap(async (req, res, url, ip) => {
    if (await health(store, req, res, url)) return;
    if (await servePhoto(req, res, url)) return;
    await refreshPhotos();
    if (await handlePublic(req, res, url, store, ip)) return;
    if (isGet(req) && serveStatic(req, res, PUBLIC_DIR, url.pathname, settings.isProduction)) return;
    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { message: 'Not found.' });
    sendHtml(res, 404, notFound(url));
  });
}

/** The admin website for the team. Run it on its own address (e.g. admin.yourdomain.com). */
export function createAdminApp(store              ) {
  const users = new UserStore(store.db);
  const notFound = () => '<!doctype html><title>Not found</title><p>Page not found. <a href="/admin">Go to the admin</a></p>';
  return wrap(async (req, res, url, ip) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (await health(store, req, res, url)) return;
    if (await servePhoto(req, res, url)) return;
    if (isGet(req) && (url.pathname === '/' || url.pathname === '')) return redirect(res, '/admin');
    if (isGet(req) && url.pathname === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return void res.end('User-agent: *\nDisallow: /\n');
    }
    if (url.pathname.startsWith('/admin')) await refreshPhotos();
    if (await handleAdmin(req, res, url, store, users, ip)) return;
    // The website's own photos (for previews) and the admin's styles/scripts/icons.
    if (isGet(req) && url.pathname.startsWith('/images/') && serveStatic(req, res, PUBLIC_DIR, url.pathname, settings.isProduction)) return;
    if (isGet(req) && serveStatic(req, res, ADMIN_PUBLIC_DIR, url.pathname, settings.isProduction)) return;
    if (isGet(req) && /^\/(favicon\.svg|apple-touch-icon\.png)$/.test(url.pathname) && serveStatic(req, res, PUBLIC_DIR, url.pathname, settings.isProduction)) return;
    sendHtml(res, 404, notFound());
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const which = process.argv[2] ?? 'both';
  const store = await openStore();
  const servers                                    = [];
  console.log('');
  const problems = adminConfigProblems();
  const adminNote = problems.length ? '  (NOT SET UP — ' + problems.join(' ') + ')' : '';
  if (which === 'both' && settings.adminHost) {
    const one = createServer(createCombinedApp(store, settings.adminHost));
    one.listen(settings.port, () => {
      console.log(`  Public website:  port ${settings.port} (every address except the admin one)`);
      console.log(`  Admin website:   https://${settings.adminHost}${adminNote}`);
    });
    servers.push(one);
  } else {
    if (which === 'both' || which === 'site') {
      const site = createServer(createSiteApp(store));
      site.listen(settings.port, () => console.log(`  Public website:  http://localhost:${settings.port}`));
      servers.push(site);
    }
    if (which === 'both' || which === 'admin') {
      const admin = createServer(createAdminApp(store));
      admin.listen(settings.adminPort, () => console.log(`  Admin website:   http://localhost:${settings.adminPort}${adminNote}`));
      servers.push(admin);
    }
  }
  setTimeout(() => {
    const missing = setupChecklist(business).filter((c) => !c.done).length;
    console.log(`  Mode: ${settings.isProduction ? 'production' : 'development'} · placeholders ${settings.showPlaceholders ? 'visible' : 'hidden'}`);
    console.log(`  Database: ${settings.tursoUrl ? 'Turso (online) ' + settings.tursoUrl.replace(/\?.*$/, '') : path.resolve(settings.databasePath)}`);
    if (missing) console.log(`  Setup: ${missing} business details still missing (run: npm run setup-check)`);
    console.log('');
  }, 50);
  // Finish requests in progress, close the database cleanly, then stop (the host restarts us on deploys).
  const shutdown = () => {
    let open = servers.length;
    servers.forEach((s) => {
      s.close(() => { if (--open === 0) { store.db.close(); process.exit(0); } });
      s.closeIdleConnections();
    });
    setTimeout(() => { try { store.db.close(); } catch { /* already closed */ } process.exit(0); }, 8000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
