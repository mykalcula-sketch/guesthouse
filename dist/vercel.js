// Generated from src/vercel.ts by npm run build:vercel — edit the file in src/, not this one.
// Entry point for Vercel (see api/index.js and vercel.json).
//
// Vercel runs the website as a "function" that starts fresh from time to time and
// keeps no files, so on Vercel:
//   • bookings, team logins and uploaded photos live in the online database (Turso);
//   • the public website and the admin share one Vercel project: requests for
//     ADMIN_HOST (e.g. admin.yourguesthouse.com) get the admin, everything else gets
//     the public website — which has no admin pages at all.

                                                                 
import { settings } from './lib/env.js';
import { createCombinedApp, createSiteApp, openStore } from './server.js';

                                                                  
let app                      = null;

function problemsForVercel()           {
  const out           = [];
  if (!settings.tursoUrl) out.push('TURSO_DATABASE_URL is not set — Vercel keeps no files, so the website needs the online database.');
  if (settings.tursoUrl && !settings.tursoToken) out.push('TURSO_AUTH_TOKEN is not set.');
  return out;
}

async function build()               {
  const store = await openStore();
  return settings.adminHost ? createCombinedApp(store, settings.adminHost) : createSiteApp(store);
}

/**
 * Vercel sends every address to this one function. The original address arrives
 * either unchanged or as ?__path=… (see vercel.json); both work.
 */
function restoreUrl(req                 )       {
  const url = new URL(req.url ?? '/', 'http://x');
  const original = url.searchParams.get('__path');
  if (original === null) return;
  url.searchParams.delete('__path');
  const qs = url.searchParams.toString();
  req.url = (original.startsWith('/') ? original : `/${original}`) + (qs ? `?${qs}` : '');
}

export default async function handler(req                 , res                )                {
  restoreUrl(req);
  const problems = problemsForVercel();
  if (problems.length) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(`The website is not set up yet:\n\n- ${problems.join('\n- ')}\n\nSee README → "Put it online on Vercel".`);
    return;
  }
  try {
    app ??= build();
    await (await app)(req, res);
  } catch (err) {
    app = null; // try again on the next visit (e.g. the database was briefly unreachable)
    console.error('[vercel] could not start', err);
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('The website is starting or the database cannot be reached. Please try again in a moment.');
    }
  }
}
