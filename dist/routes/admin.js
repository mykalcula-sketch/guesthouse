// Generated from src/routes/admin.ts by npm run build:vercel — edit the file in src/, not this one.
// Admin area. EVERY route here checks the signed session cookie on the server
// before doing anything; hiding links in the page is never relied upon.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
                                                                 
import { RateLimiter } from '../auth/rateLimit.js';
import { clearSessionCookie, createSessionToken, parseCookies, SESSION_COOKIE, sessionCookie, verifySessionToken } from '../auth/session.js';
import { business } from '../config/business.js';
                                                   
import { BookingError,                                                  } from '../db/bookings.js';
import { BLOCKING_STATUSES, BOOKING_STATUSES, PAYMENT_STATUSES,                                        } from '../db/database.js';
import { envOwner, UserError,                                           } from '../db/users.js';
import { addDays, isValidDate, todayIn } from '../lib/dates.js';
import { adminConfigProblems, settings, setupCodeEnabled } from '../lib/env.js';
import { deletePhoto, isPhotoKind, listPhotos, MAX_PHOTO_BYTES, PhotoError, photoPlaces, refreshPhotos, savePhoto } from '../lib/photos.js';
import { setupChecklist } from '../lib/setup.js';
import { validateBookingRequest } from '../lib/validation.js';
import { SettingsStore } from '../db/settings.js';
import { TELEGRAM_CHAT_KEY, TELEGRAM_TITLE_KEY, telegramChat } from '../lib/notify.js';
import { findChats, sendTelegram, telegramToken, tokenLooksValid } from '../lib/telegram.js';
import { readForm, readRaw, redirect, sameOrigin, sendHtml, sendJson } from '../http.js';
import {
  accountPage, telegramPage, bookingDetailPage, bookingsPage, calendarPage, firstOwnerPage, loginPage, newBookingPage, photosPage, receiptPage, teamPage, todayPage,
                                    
} from '../views/admin/admin.js';
import { ADMIN_LANG_COOKIE, adminLang, safeBack, withAdminLang,                } from '../views/admin/i18n.js';

const loginLimiter = new RateLimiter(5, 15 * 60 * 1000); // 5 attempts per 15 minutes per IP

const FLASH                         = {
  saved: 'Changes saved.',
  note: 'Note added.',
  created: 'Booking added.',
  uploaded: 'Photo uploaded.',
  deleted: 'Photo deleted.',
  blocked: 'Dates blocked.',
  team: 'Team updated.',
  password: 'Password changed.',
  telegram: 'Telegram settings saved.',
  tgtest: 'Test message sent. Check your Telegram group.',
};

// ---------------------------------------------------------------- sessions

function subjectFor(user           )         {
  return user.fromEnv ? `env:${user.username}` : `db:${user.id}:${user.sessionVersion}`;
}

function csrfFor(token        )         {
  return createHmac('sha256', settings.admin.sessionSecret).update(`csrf:${token}`).digest('base64url');
}

async function getSession(req                 , users           )                               {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  const subject = verifySessionToken(token, settings.admin.sessionSecret);
  if (!subject) return null;
  let user                   = null;
  const owner = envOwner();
  if (subject.startsWith('env:')) {
    if (owner && subject === `env:${owner.username}`) user = owner;
  } else {
    const m = /^db:(\d+):(\d+)$/.exec(subject);
    const found = m ? await users.get(Number(m[1])) : null;
    if (found && found.active && found.sessionVersion === Number(m [2])) user = found;
  }
  return user ? { user, csrf: csrfFor(token ) } : null;
}

function safeEqual(a        , b        )          {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

function forbidden(res                )       {
  sendHtml(res, 403, '<!doctype html><title>Forbidden</title><p>This action was blocked for security reasons. Please go back, reload the page and try again.</p><p><a href="/admin">Back to admin</a></p>');
}

function notFound(res                )       {
  sendHtml(res, 404, '<!doctype html><title>Not found</title><p>Page not found. <a href="/admin">Back to admin</a></p>');
}

// ---------------------------------------------------------------- helpers

async function todayOverview(store              , today        )                                                                                                                        {
  const horizon = addDays(today, 60);
  const entries = await store.between(addDays(today, -1), horizon);
  const solid = entries.filter((e) => e.kind === 'block' || BLOCKING_STATUSES.includes(e.status));
  const units = business.units.map((u) => {
    const mine = solid.filter((e) => e.unitId === u.id);
    return {
      unitId: u.id,
      current: mine.find((e) => e.checkIn <= today && today < e.checkOut) ?? null,
      next: mine.filter((e) => e.checkIn > today).sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0] ?? null,
    };
  });
  const guests = solid.filter((e) => e.kind === 'booking');
  return {
    units,
    arrivals: guests.filter((e) => e.checkIn === today),
    departures: guests.filter((e) => e.checkOut === today),
    upcoming: guests.filter((e) => e.checkIn > today && e.checkIn <= addDays(today, 14)).sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
    requests: (await store.list('follow-up', today)).filter((b) => b.status === 'NEW'),
  };
}

function monthParam(value               , today        )         {
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : today.slice(0, 7);
}

function calendarEntries(store              , month        )                     {
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return store.between(first, addDays(first, days));
}

// ---------------------------------------------------------------- routes

export async function handleAdmin(req                 , res                , url     , store              , users           , ip        )                   {
  const { pathname } = url;
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) return false;

  // Language switch (English / አማርኛ). It only stores a preference, so it works before signing in too.
  if (pathname === '/admin/lang' && (req.method ?? 'GET') === 'GET') {
    const to            = url.searchParams.get('to') === 'am' ? 'am' : 'en';
    const cookie = `${ADMIN_LANG_COOKIE}=${to}; Path=/admin; Max-Age=31536000; SameSite=Lax${settings.isProduction ? '; Secure' : ''}`;
    redirect(res, safeBack(url.searchParams.get('back')), { 'Set-Cookie': cookie });
    return true;
  }
  const lang            = parseCookies(req.headers.cookie)[ADMIN_LANG_COOKIE] === 'am' ? 'am' : 'en';
  const back = (req.method ?? 'GET') === 'GET'
    ? pathname + url.search
    : pathname.replace(/\/(update|notes|login|logout|block|active|role|password|delete)$/, '').replace(/\/team\/\d+$/, '/team').replace(/\/photos\/.*$/, '/photos');
  return withAdminLang(lang, safeBack(back), () => handleAdminInner(req, res, url, store, users, ip));
}

async function handleAdminInner(req                 , res                , url     , store              , users           , ip        )                   {
  const { pathname } = url;
  const method = req.method ?? 'GET';
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  const problems = adminConfigProblems();
  if (problems.length) {
    sendHtml(res, 503, loginPage({ setupProblems: problems }));
    return true;
  }

  // ---- First owner account. Only possible while NO owner exists, and only with the
  // secret SETUP_CODE from the server settings. Afterwards this page is switched off.
  const hasOwner = !!envOwner() || (await users.hasOwner());
  if (!hasOwner) {
    if (!setupCodeEnabled()) {
      sendHtml(res, 503, loginPage({ setupProblems: ['There is no owner account yet. Add SETUP_CODE (a secret of 12+ characters) to the server settings and open this page again — or set ADMIN_USERNAME and ADMIN_PASSWORD_HASH.'] }));
      return true;
    }
    if (pathname !== '/admin/setup') return redirect(res, '/admin/setup'), true;
    if (method === 'POST') {
      if (!sameOrigin(req)) return forbidden(res), true;
      if (!loginLimiter.attempt(ip)) {
        sendHtml(res, 429, firstOwnerPage({ error: 'Too many sign-in attempts. Please wait 15 minutes and try again.', form: {} }));
        return true;
      }
      const form = await readForm(req);
      const show = (status        , error        ) => sendHtml(res, status, firstOwnerPage({ error, form: { displayName: form.displayName ?? '', username: form.username ?? '' } }));
      if (!safeEqual(form.code ?? '', settings.admin.setupCode)) return show(401, 'The setup code is not correct.'), true;
      if ((form.password ?? '') !== (form.password2 ?? '')) return show(400, 'The two passwords are not the same.'), true;
      try {
        const owner = await users.createFirstOwner({ username: form.username ?? '', displayName: form.displayName ?? '', password: form.password ?? '' });
        loginLimiter.reset(ip);
        const token = createSessionToken(subjectFor(owner), settings.admin.sessionSecret);
        redirect(res, '/admin', { 'Set-Cookie': sessionCookie(token, settings.isProduction) });
      } catch (err) {
        if (!(err instanceof UserError)) throw err;
        show(400, err.message);
      }
      return true;
    }
    sendHtml(res, 200, firstOwnerPage({ form: {} }));
    return true;
  }
  if (pathname === '/admin/setup' && method === 'GET') return redirect(res, '/admin'), true;

  // ---- Sign in / out
  if (pathname === '/admin/login' && method === 'POST') {
    if (!sameOrigin(req)) return forbidden(res), true;
    if (!loginLimiter.attempt(ip)) {
      sendHtml(res, 429, loginPage({ setupProblems: [], error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' }));
      return true;
    }
    const form = await readForm(req);
    const user = await users.authenticate(form.username ?? '', form.password ?? '');
    if (!user) {
      sendHtml(res, 401, loginPage({ setupProblems: [], error: 'Incorrect username or password.' }));
      return true;
    }
    loginLimiter.reset(ip);
    const token = createSessionToken(subjectFor(user), settings.admin.sessionSecret);
    redirect(res, '/admin', { 'Set-Cookie': sessionCookie(token, settings.isProduction) });
    return true;
  }

  const session = await getSession(req, users);
  if (!session) {
    if (method === 'GET' || method === 'HEAD') {
      if (pathname !== '/admin') return redirect(res, '/admin'), true;
      sendHtml(res, 200, loginPage({ setupProblems: [] }));
    } else if (pathname.endsWith('/upload')) {
      sendJson(res, 401, { message: 'Please sign in again.' });
    } else {
      sendHtml(res, 401, loginPage({ setupProblems: [], error: 'Your session has ended. Please sign in again.' }));
    }
    return true;
  }

  // From here on the visitor is a signed-in team member.
  const me = session.user;
  const actor = me.displayName;
  const today = todayIn(business.timezone);
  const msg = FLASH[url.searchParams.get('msg') ?? ''];

  // ---- Photo upload: the browser sends the (already resized) image bytes directly.
  const upload = /^\/admin\/photos\/([\w-]+)\/(\w+)\/upload$/.exec(pathname);
  if (upload && method === 'POST') {
    if (!sameOrigin(req)) return sendJson(res, 403, { message: 'Blocked for security reasons. Reload the page.' }), true;
    if (!safeEqual(String(req.headers['x-csrf-token'] ?? ''), session.csrf)) return sendJson(res, 403, { message: 'Your session changed. Reload the page and try again.' }), true;
    const [, place, kind] = upload;
    if (!isPhotoKind(kind) || !photoPlaces().some((p) => p.id === place && p.kinds.includes(kind))) return sendJson(res, 404, { message: 'Unknown photo space.' }), true;
    try {
      const saved = await savePhoto(place, kind, await readRaw(req, MAX_PHOTO_BYTES));
      sendJson(res, 201, { file: saved.file });
    } catch (err) {
      if (err instanceof PhotoError) sendJson(res, 400, { message: err.message });
      else throw err;
    }
    return true;
  }

  let form                         = {};
  if (method === 'POST') {
    if (!sameOrigin(req)) return forbidden(res), true;
    form = await readForm(req);
    if (typeof form.csrf !== 'string' || !safeEqual(form.csrf, session.csrf)) return forbidden(res), true;
  }

  if (pathname === '/admin/logout' && method === 'POST') {
    redirect(res, '/admin', { 'Set-Cookie': clearSessionCookie(settings.isProduction) });
    return true;
  }

  // ---- Today
  if (pathname === '/admin' && method === 'GET') {
    sendHtml(res, 200, todayPage({ session, today, ...(await todayOverview(store, today)), counts: await store.counts(today), checklist: setupChecklist(business), flash: msg }));
    return true;
  }

  // ---- Calendar + blocked dates
  if (pathname === '/admin/calendar' && method === 'GET') {
    const month = monthParam(url.searchParams.get('month'), today);
    sendHtml(res, 200, calendarPage({ session, month, today, entries: await calendarEntries(store, month), flash: msg }));
    return true;
  }
  if (pathname === '/admin/calendar/block' && method === 'POST') {
    const unitOk = business.units.some((u) => u.id === form.unitId);
    const from = form.from ?? '';
    const to = form.to ?? '';
    const reRender = async (error        ) => {
      const month = isValidDate(from) ? from.slice(0, 7) : today.slice(0, 7);
      sendHtml(res, 400, calendarPage({ session, month, today, entries: await calendarEntries(store, month), error, blockForm: form }));
    };
    if (!unitOk) return await reRender('Choose a room.'), true;
    if (!isValidDate(from) || !isValidDate(to)) return await reRender('Choose both dates.'), true;
    if (to < from) return await reRender('The last night must be on or after the first night.'), true;
    try {
      await store.createBlock(form.unitId, from, addDays(to, 1), form.reason ?? '', actor);
      redirect(res, `/admin/calendar?month=${from.slice(0, 7)}&msg=blocked`);
    } catch (err) {
      if (!(err instanceof BookingError)) throw err;
      await reRender(`Not blocked: ${err.message}`);
    }
    return true;
  }

  // ---- Bookings
  if ((pathname === '/admin/bookings' || pathname === '/admin/bookings/') && method === 'GET') {
    const raw = url.searchParams.get('filter');
    const filter             = raw === 'upcoming' || raw === 'all' || raw === 'closed' ? raw : 'follow-up';
    sendHtml(res, 200, bookingsPage({ session, filter, today, bookings: await store.list(filter, today), counts: await store.counts(today), flash: msg }));
    return true;
  }

  if (pathname === '/admin/bookings/new') {
    if (method === 'GET') {
      sendHtml(res, 200, newBookingPage({ session, values: { guests: '1', status: 'CONFIRMED' }, errors: {} }));
      return true;
    }
    if (method === 'POST') {
      // The team may record stays that already started, so past dates are allowed here.
      const result = validateBookingRequest({ ...form }, { units: business.units, today, minimumNights: null, allowPast: true, lang: adminLang() });
      const status = (BOOKING_STATUSES                     ).includes(form.status) ? (form.status                 ) : 'CONFIRMED';
      const payment = (PAYMENT_STATUSES                     ).includes(form.paymentStatus) ? (form.paymentStatus                 ) : 'UNPAID';
      const errors = result.ok ? {} : { ...result.errors };
      if (!form.unitId || form.unitId === 'any') errors.unitId = 'Choose a room.';
      if (!result.ok || Object.keys(errors).length) {
        sendHtml(res, 400, newBookingPage({ session, values: form, errors }));
        return true;
      }
      try {
        const booking = await store.createManual(result.data, status, payment, actor);
        redirect(res, `/admin/bookings/${booking.id}?msg=created`);
      } catch (err) {
        if (!(err instanceof BookingError)) throw err;
        sendHtml(res, 409, newBookingPage({ session, values: form, errors: {}, error: err.message }));
      }
      return true;
    }
  }

  const receipt = /^\/admin\/bookings\/(\d+)\/receipt$/.exec(pathname);
  if (receipt && method === 'GET') {
    const booking = await store.get(Number(receipt[1]));
    if (!booking || booking.kind !== 'booking') return notFound(res), true;
    sendHtml(res, 200, receiptPage({ session, booking, today, lang: url.searchParams.get('lang') }));
    return true;
  }

  const match = /^\/admin\/bookings\/(\d+)(\/update|\/notes)?$/.exec(pathname);
  if (match) {
    const id = Number(match[1]);
    if (!(await store.get(id))) return notFound(res), true;
    const renderDetail = async (status        , opts                                     = {}) => {
      const fresh = (await store.get(id)) ;
      const [overlaps, notes, history] = await Promise.all([store.overlapping(fresh), store.notes(id), store.history(id)]);
      sendHtml(res, status, bookingDetailPage({ session, booking: fresh, overlaps, notes, history, ...opts }));
    };

    if (!match[2] && method === 'GET') return await renderDetail(200, { flash: msg }), true;

    if (match[2] === '/update' && method === 'POST') {
      const changes                                        = {};
      if (form.status !== undefined) {
        if (!(BOOKING_STATUSES                     ).includes(form.status)) return await renderDetail(400, { error: 'Unknown booking status.' }), true;
        changes.status = form.status                 ;
      }
      if (form.paymentStatus !== undefined) {
        if (!(PAYMENT_STATUSES                     ).includes(form.paymentStatus)) return await renderDetail(400, { error: 'Unknown payment status.' }), true;
        changes.paymentStatus = form.paymentStatus                 ;
      }
      if (form.unitId !== undefined) {
        if (form.unitId && !business.units.some((u) => u.id === form.unitId)) return await renderDetail(400, { error: 'Unknown room.' }), true;
        changes.unitId = form.unitId || null;
      }
      if (form.checkIn !== undefined || form.checkOut !== undefined) {
        if (!isValidDate(form.checkIn) || !isValidDate(form.checkOut)) return await renderDetail(400, { error: 'Please enter valid dates.' }), true;
        changes.checkIn = form.checkIn;
        changes.checkOut = form.checkOut;
      }
      if (form.guests !== undefined) {
        const g = Number(form.guests);
        if (!Number.isInteger(g) || g < 1 || g > 30) return await renderDetail(400, { error: 'Guests must be a whole number from 1 to 30.' }), true;
        changes.guests = g;
      }
      if (form.quotedAmount !== undefined) {
        const amount = form.quotedAmount.trim() === '' ? null : Number(form.quotedAmount);
        if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return await renderDetail(400, { error: 'The price must be a positive number.' }), true;
        changes.quotedAmount = amount;
      }
      if (form.paidAmount !== undefined) {
        const paid = form.paidAmount.trim() === '' ? null : Number(form.paidAmount);
        if (paid !== null && (!Number.isFinite(paid) || paid < 0)) return await renderDetail(400, { error: 'The amount paid must be a positive number.' }), true;
        changes.paidAmount = paid;
      }
      if (form.quotedCurrency !== undefined) {
        changes.quotedCurrency = form.quotedCurrency === 'ETB' || form.quotedCurrency === 'USD' ? (form.quotedCurrency            ) : null;
      }
      try {
        await store.update(id, changes, actor);
        redirect(res, `/admin/bookings/${id}?msg=saved`);
      } catch (err) {
        if (!(err instanceof BookingError)) throw err;
        await renderDetail(409, { error: `Not saved: ${err.message}` });
      }
      return true;
    }

    if (match[2] === '/notes' && method === 'POST') {
      try {
        await store.addNote(id, actor, form.body ?? '');
        redirect(res, `/admin/bookings/${id}?msg=note`);
      } catch (err) {
        if (!(err instanceof BookingError)) throw err;
        await renderDetail(400, { error: err.message });
      }
      return true;
    }
  }

  // ---- Photos
  const photosView = async (status        , opts                                     = {}) => {
    await refreshPhotos(true);
    sendHtml(res, status, photosPage({ session, places: photoPlaces().map((p) => ({ ...p, photos: listPhotos(p.id) })), ...opts }));
  };
  if (pathname === '/admin/photos' && method === 'GET') return await photosView(200, { flash: msg }), true;
  const photoDelete = /^\/admin\/photos\/([\w-]+)\/(\w+)\/delete$/.exec(pathname);
  if (photoDelete && method === 'POST') {
    const [, place, kind] = photoDelete;
    try {
      if (!isPhotoKind(kind)) throw new PhotoError('Photo not found.');
      await deletePhoto(place, kind);
      redirect(res, `/admin/photos?msg=deleted#place-${place}`);
    } catch (err) {
      if (!(err instanceof PhotoError)) throw err;
      await photosView(400, { error: err.message });
    }
    return true;
  }

  // ---- My account
  if (pathname === '/admin/account' && method === 'GET') return sendHtml(res, 200, accountPage({ session, flash: msg })), true;
  if (pathname === '/admin/account/password' && method === 'POST') {
    if (me.fromEnv) return sendHtml(res, 400, accountPage({ session, error: 'The main owner password is changed in the .env file.' })), true;
    if (!(await users.checkPassword(me.id, form.current ?? ''))) return sendHtml(res, 400, accountPage({ session, error: 'Your current password is not correct.' })), true;
    try {
      await users.setPassword(me.id, form.password ?? '');
      // Sign in again with the new session version on this device.
      const fresh = (await users.get(me.id)) ;
      const token = createSessionToken(subjectFor(fresh), settings.admin.sessionSecret);
      redirect(res, '/admin/account?msg=password', { 'Set-Cookie': sessionCookie(token, settings.isProduction) });
    } catch (err) {
      if (!(err instanceof UserError)) throw err;
      sendHtml(res, 400, accountPage({ session, error: err.message }));
    }
    return true;
  }

  // ---- Telegram (owners only)
  if (pathname === '/admin/telegram' || pathname.startsWith('/admin/telegram/')) {
    if (me.role !== 'owner') return forbidden(res), true;
    const tokenOk = tokenLooksValid(telegramToken());
    const fromEnv = !!(process.env.TELEGRAM_CHAT_ID || '').trim();
    const view = async (status        , opts                                                                                            = {}) =>
      sendHtml(res, status, telegramPage({ session, tokenOk, fromEnv, chat: await telegramChat(store.db), ...opts }));
    if (pathname === '/admin/telegram' && method === 'GET') return await view(200, { flash: msg }), true;
    if (method !== 'POST') return notFound(res), true;
    if (!tokenOk) return await view(400, { error: 'Add TELEGRAM_BOT_TOKEN to the hosting settings first.' }), true;
    const settingsStore = new SettingsStore(store.db);
    try {
      if (pathname === '/admin/telegram/find') return await view(200, { chats: await findChats() }), true;
      if (pathname === '/admin/telegram/use') {
        const chatId = (form.chatId ?? '').trim();
        if (!/^-?\d{3,20}$/.test(chatId)) return await view(400, { error: 'Unknown Telegram chat.' }), true;
        await sendTelegram(chatId, `✅ <b>Connected.</b> New booking requests from the website will appear here.`);
        await settingsStore.set(TELEGRAM_CHAT_KEY, chatId);
        await settingsStore.set(TELEGRAM_TITLE_KEY, (form.title ?? '').slice(0, 120) || chatId);
        return redirect(res, '/admin/telegram?msg=telegram'), true;
      }
      if (pathname === '/admin/telegram/test') {
        const chat = await telegramChat(store.db);
        if (!chat) return await view(400, { error: 'Choose a group first.' }), true;
        await sendTelegram(chat.id, `👋 Test message from your guest house website (sent by ${me.displayName.replace(/[<>&]/g, '')}).`);
        return redirect(res, '/admin/telegram?msg=tgtest'), true;
      }
      if (pathname === '/admin/telegram/stop') {
        await settingsStore.set(TELEGRAM_CHAT_KEY, null);
        await settingsStore.set(TELEGRAM_TITLE_KEY, null);
        return redirect(res, '/admin/telegram?msg=telegram'), true;
      }
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      return await view(502, { error: `Telegram: ${why}` }), true;
    }
    return notFound(res), true;
  }

  // ---- Team (owners only — checked here on the server for every action)
  if (pathname === '/admin/team' || pathname.startsWith('/admin/team/')) {
    if (me.role !== 'owner') return forbidden(res), true;
    const teamView = async (status        , opts                                                                    = {}) =>
      sendHtml(res, status, teamPage({ session, users: await users.list(), owner: envOwner(), ...opts }));
    if (pathname === '/admin/team' && method === 'GET') return await teamView(200, { flash: msg }), true;
    try {
      if (pathname === '/admin/team' && method === 'POST') {
        await users.create({ username: form.username ?? '', displayName: form.displayName ?? '', role: (form.role        ) ?? 'staff', password: form.password ?? '' });
        return redirect(res, '/admin/team?msg=team'), true;
      }
      const teamAction = /^\/admin\/team\/(\d+)\/(active|role|password)$/.exec(pathname);
      if (teamAction && method === 'POST') {
        const targetId = Number(teamAction[1]);
        if (!me.fromEnv && targetId === me.id && teamAction[2] !== 'password') throw new UserError('You cannot switch off or demote your own account.');
        if (teamAction[2] === 'active') await users.setActive(targetId, form.active === '1');
        if (teamAction[2] === 'role') await users.setRole(targetId, form.role        );
        if (teamAction[2] === 'password') await users.setPassword(targetId, form.password ?? '');
        return redirect(res, '/admin/team?msg=team'), true;
      }
    } catch (err) {
      if (!(err instanceof UserError)) throw err;
      return await teamView(400, { error: err.message, form: pathname === '/admin/team' ? { ...form, password: '' } : undefined }), true;
    }
  }

  notFound(res);
  return true;
}

