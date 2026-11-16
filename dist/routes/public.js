// Generated from src/routes/public.ts by npm run build:vercel — edit the file in src/, not this one.
// Public pages and the public booking API.

import { notifyNewRequest } from '../lib/notify.js';
                                                                 
import { RateLimiter } from '../auth/rateLimit.js';
import { business } from '../config/business.js';
                                               
import { getDictionary, isLang } from '../i18n/index.js';
import { BookingError,                   } from '../db/bookings.js';
import { nightsBetween, todayIn } from '../lib/dates.js';
import { isHttpsUrl } from '../lib/contact.js';
import { validateBookingRequest, validateStay } from '../lib/validation.js';
import { readJson, sendHtml, sendJson } from '../http.js';
import { heroIllustration, ILLUSTRATION_TONES, unitIllustration } from '../views/illustrations.js';
import { renderHome } from '../views/layout.js';

const requestLimiter = new RateLimiter(8, 60 * 60 * 1000); // 8 booking requests per hour per IP
const searchLimiter = new RateLimiter(60, 10 * 60 * 1000);

function rules(lang      ) {
  return { units: business.units, today: todayIn(business.timezone), minimumNights: business.policies.minimumNights, lang };
}

export async function handlePublic(req                 , res                , url     , store              , ip        )                   {
  const { pathname } = url;
  const method = req.method ?? 'GET';

  if ((method === 'GET' || method === 'HEAD') && (pathname === '/' || pathname === '/am' || pathname === '/am/')) {
    sendHtml(res, 200, renderHome(pathname === '/' ? 'en' : 'am'));
    return true;
  }
  if (method === 'GET' && pathname.startsWith('/illustrations/')) {
    const name = pathname.slice('/illustrations/'.length);
    let svg                = null;
    if (name === 'hero.svg') svg = heroIllustration();
    for (const tone of ILLUSTRATION_TONES) if (name === `unit-${tone}.svg`) svg = unitIllustration(tone);
    if (!svg) return false;
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' });
    res.end(svg);
    return true;
  }
  if (method === 'GET' && pathname === '/robots.txt') {
    const base = isHttpsUrl(business.siteUrl) ? business.siteUrl .replace(/\/$/, '') : null;
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    res.end(`User-agent: *\nDisallow: /api/\n${base ? `\nSitemap: ${base}/sitemap.xml\n` : ''}`);
    return true;
  }
  if (method === 'GET' && pathname === '/sitemap.xml') {
    if (!isHttpsUrl(business.siteUrl)) return false;
    const base = business.siteUrl .replace(/\/$/, '');
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url><url><loc>${base}/am</loc></url></urlset>`);
    return true;
  }

  // ---- Availability: only CONFIRMED / CHECKED-IN stays block a unit. Never reveals guest details.
  if (method === 'POST' && pathname === '/api/availability') {
    const body = await readJson(req);
    const lang       = isLang(body.lang) ? body.lang : 'en';
    if (!searchLimiter.attempt(ip)) return sendJson(res, 429, { message: getDictionary(lang).errors.tooManySearches }), true;
    const result = validateStay(body, rules(lang));
    if (!result.ok) return sendJson(res, 400, { errors: result.errors }), true;
    const { checkIn, checkOut, guests, unitId } = result.data;
    const blocked = await store.blockedUnitIds(checkIn, checkOut);
    const units = business.units
      .filter((u) => !unitId || u.id === unitId)
      .map((u) => ({
        id: u.id,
        name: typeof u.name === 'string' ? u.name : (lang === 'am' ? u.name.am : undefined) ?? u.name.en,
        status: blocked.has(u.id) ? 'booked' : u.maxGuests && guests > u.maxGuests ? 'too_many_guests' : 'available',
      }));
    sendJson(res, 200, { checkIn, checkOut, nights: nightsBetween(checkIn, checkOut), units });
    return true;
  }

  // ---- Booking request: stored as NEW. Never confirmed automatically.
  if (method === 'POST' && pathname === '/api/booking-requests') {
    const body = await readJson(req);
    const lang       = isLang(body.lang) ? body.lang : 'en';
    const t = getDictionary(lang);
    if (typeof body.website === 'string' && body.website.trim()) {
      return sendJson(res, 400, { message: t.errors.rejected }), true; // spam trap
    }
    const result = validateBookingRequest(body, rules(lang));
    if (!result.ok) return sendJson(res, 400, { errors: result.errors, message: t.booking.errorTitle }), true;

    const key = typeof body.idempotencyKey === 'string' && /^[\w-]{8,80}$/.test(body.idempotencyKey) ? body.idempotencyKey : null;
    // Retries of an already-stored submission are always allowed through to return the original reference.
    const isRetry = key !== null && (await store.db.get('SELECT 1 AS yes FROM bookings WHERE idempotency_key = ?', [key])) !== null;
    if (!isRetry && !requestLimiter.attempt(ip)) {
      return sendJson(res, 429, { message: t.errors.tooManyRequests }), true;
    }
    try {
      const { booking, duplicate } = await store.createRequest(result.data, key);
      // Tell the team on Telegram (waits at most a few seconds; never stops the booking).
      if (!duplicate) await notifyNewRequest(store.db, booking);
      sendJson(res, duplicate ? 200 : 201, { reference: booking.reference, status: 'REQUEST_RECEIVED', confirmed: false });
    } catch (err) {
      if (err instanceof BookingError && err.code === 'UNIT_UNAVAILABLE') {
        sendJson(res, 409, { errors: { unitId: t.errors.unitUnavailable }, message: t.errors.unitUnavailable });
      } else throw err;
    }
    return true;
  }

  return false;
}
