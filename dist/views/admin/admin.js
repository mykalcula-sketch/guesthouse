// Generated from src/views/admin/admin.ts by npm run build:vercel — edit the file in src/, not this one.
// Admin pages (server-rendered; they work even without JavaScript).

import { business } from '../../config/business.js';
import { BLOCKING_STATUSES, BOOKING_STATUSES, FOLLOW_UP_STATUSES, PAYMENT_STATUSES,                                        } from '../../db/database.js';
                                                                                    
                                                   
import { tr } from '../../i18n/index.js';
import { whatsappLink, telLink } from '../../lib/contact.js';
import { addDays, describeDuration, formatDisplayDate, nightsBetween, parseDate } from '../../lib/dates.js';
import { html, raw,               } from '../../lib/html.js';
import { PHOTO_KIND_LABELS,                                  } from '../../lib/photos.js';
                                                        
import { icon } from '../icons.js';
import { settings } from '../../lib/env.js';
import { logoIconSvg, logoMark } from '../logo.js';
import { adminLang, adminPath, L } from './i18n.js';

                                                               

export const STATUS_LABELS                                = {
  NEW: 'New request',
  CONTACTED: 'Contacted',
  PENDING_PAYMENT: 'Waiting for payment',
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked in',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const PAYMENT_LABELS                                = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Partially paid',
  PAID: 'Paid',
  REFUNDED: 'Refunded',
};

export function unitName(id               )         {
  if (!id) return L('No preference');
  const unit = business.units.find((u) => u.id === id);
  return unit ? tr(unit.name, adminLang()) : id;
}

function siteName()         {
  return business.name ?? business.placeholderName;
}

const RECEIPT_STATUSES                  = ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'];

function moneyText(amount        , currency               )         {
  const n = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
  if (currency === 'USD') return `US$${n}`;
  return `${n} ${adminLang() === 'am' ? 'ብር' : 'ETB'}`;
}

function dateLocale()         {
  return adminLang() === 'am' ? 'am-ET' : 'en-GB';
}

function nightsText(n        )         {
  return L(n === 1 ? '{n} night' : '{n} nights', { n });
}

function fmtDateTime(iso        )         {
  return new Intl.DateTimeFormat('en-GB', { timeZone: business.timezone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function weekday(date        )         {
  const ts = parseDate(date);
  return ts === null ? '' : new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', weekday: 'short' }).format(new Date(ts));
}

function isWeekend(date        )          {
  const ts = parseDate(date);
  return ts !== null && [0, 6].includes(new Date(ts).getUTCDay());
}

function statusPill(b         )           {
  if (b.kind === 'block') return html`<span class="pill pill-block">${L('Blocked')}</span>`;
  return html`<span class="pill pill-${b.status.toLowerCase()}">${L(STATUS_LABELS[b.status])}</span>`;
}
function paymentPill(p               )           {
  return html`<span class="pill pay-${p.toLowerCase()}">${L(PAYMENT_LABELS[p])}</span>`;
}
function csrfField(s              )           {
  return html`<input type="hidden" name="csrf" value="${s.csrf}" />`;
}

                                                                                             

const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Atkinson+Hyperlegible:wght@400;700&family=Noto+Sans+Ethiopic:wght@400;600;700&display=swap';

/** English / አማርኛ switch and light / dark switch — shown on every admin page, including sign-in. */
function prefsBar(back        )           {
  const am = adminLang() === 'am';
  return html`<div class="a-prefs">
    <nav class="a-lang" aria-label="${L('Language')}">
      <a href="/admin/lang?to=en&amp;back=${encodeURIComponent(back)}" lang="en" ${!am ? html`aria-current="true"` : ''}>EN</a>
      <a href="/admin/lang?to=am&amp;back=${encodeURIComponent(back)}" lang="am" ${am ? html`aria-current="true"` : ''}>አማርኛ</a>
    </nav>
    <button type="button" class="a-theme" data-theme-toggle aria-label="${L('Switch light or dark mode')}" title="${L('Switch light or dark mode')}">
      <span class="a-theme-moon">${icon('moon', 18)}</span><span class="a-theme-sun">${icon('sun', 18)}</span>
    </button>
  </div>`;
}

export function adminShell(opts                                                                                                               )         {
  const s = opts.session;
  const links                             = [
    ['today', '/admin', 'Today'],
    ['calendar', '/admin/calendar', 'Calendar'],
    ['bookings', '/admin/bookings', 'Bookings'],
    ['photos', '/admin/photos', 'Photos'],
    ...(s?.user.role === 'owner' ? ([['team', '/admin/team', L('Team')], ['telegram', '/admin/telegram', 'Telegram']]                              ) : []),
    ['account', '/admin/account', 'My account'],
  ];
  const back = opts.back ?? adminPath();
  const scripts = [...(opts.scripts ?? []), '/admin.js?v=3']; // page helpers first, admin.js last
  return `<!doctype html>${html`<html lang="${adminLang()}"><head>
  <meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${L(opts.title)} — ${siteName()}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <script src="/admin-boot.js?v=1"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
  <link rel="stylesheet" href="${FONTS}" />
  <link rel="stylesheet" href="/admin.css?v=5" />
  ${scripts.map((src) => html`<script src="${src}" defer></script>`)}
</head><body>
  <header class="a-header"><div class="a-wrap a-header-inner">
    <a class="a-brand" href="/admin">${logoMark(34)}<span><strong>${siteName()}</strong><small>${L('Admin')}</small></span></a>
    <div class="a-header-tools">
    ${prefsBar(back)}
    ${s ? html`<div class="a-user">
      <span>${s.user.displayName} · ${s.user.role === 'owner' ? L('Owner') : L('Team member')}</span>
      ${settings.publicSiteUrl ? html`<a href="${settings.publicSiteUrl}" target="_blank" rel="noopener">${L('View website')}</a>` : ''}
      <form method="post" action="/admin/logout">${csrfField(s)}<button class="a-link-btn" type="submit">${L('Sign out')}</button></form>
    </div>` : ''}
    </div>
  </div>
  ${s ? html`<nav class="a-wrap a-nav" aria-label="${L('Admin')}">${links.map(([key, href, label]) => html`<a href="${href}" ${opts.active === key ? html`aria-current="page"` : ''}>${L(label)}</a>`)}</nav>` : ''}
  </header>
  <main class="a-wrap a-main">${opts.body}</main>
</body></html>`}`;
}

export function loginPage(opts                                             )         {
  const body = opts.setupProblems.length
    ? html`<section class="a-card a-narrow">
        <h1>${L('Admin area is not set up yet')}</h1>
        <p>${L('For security, there is no default password. The admin login is switched off until these settings are added to the')} <code>.env</code> ${L('file on the server:')}</p>
        <ul class="a-problems">${opts.setupProblems.map((p) => html`<li>${p}</li>`)}</ul>
        <p>${L('See')} <strong>${L('README.md → "Set up the admin login"')}</strong>${L(', then restart the website.')}</p>
      </section>`
    : html`<section class="a-card a-narrow">
        <h1>${L('Sign in')}</h1>
        <p class="a-muted">${L('For the guest house team only.')}</p>
        ${opts.error ? html`<p class="a-flash a-flash-error" role="alert">${L(opts.error)}</p>` : ''}
        <form method="post" action="/admin/login" class="a-form">
          <label>${L('Username')}<input name="username" autocomplete="username" required /></label>
          <label>${L('Password')}<input name="password" type="password" autocomplete="current-password" required /></label>
          <button class="a-btn a-btn-primary" type="submit">${L('Sign in')}</button>
        </form>
      </section>`;
  return adminShell({ title: 'Sign in', body });
}

/** Creating the very first owner account (only while none exists; needs the SETUP_CODE). */
export function firstOwnerPage(opts                                                  )         {
  const v = opts.form;
  const body = html`<section class="a-card a-narrow">
    <h1>${L('Create the owner account')}</h1>
    <p class="a-muted">${L('This page works only once, before any owner account exists. Enter the setup code from your hosting settings (SETUP_CODE), then choose your name, username and password.')}</p>
    ${opts.error ? html`<p class="a-flash a-flash-error" role="alert">${L(opts.error)}</p>` : ''}
    <form method="post" action="/admin/setup" class="a-form">
      <label>${L('Setup code')}<input name="code" type="password" required autocomplete="off" /></label>
      <label>${L('Your name')}<input name="displayName" required maxlength="60" value="${v.displayName ?? ''}" /></label>
      <label>${L('Username')}<input name="username" required pattern="[A-Za-z0-9._\\-]{3,32}" autocomplete="username" value="${v.username ?? ''}" /></label>
      <label>${L('Password (12+ characters)')}<input name="password" type="password" minlength="12" required autocomplete="new-password" /></label>
      <label>${L('Password again')}<input name="password2" type="password" minlength="12" required autocomplete="new-password" /></label>
      <button class="a-btn a-btn-primary" type="submit">${L('Create account and sign in')}</button>
    </form>
    <p class="a-muted a-small">${L('After this, the setup page switches itself off. Add your team on the Team page.')}</p>
  </section>`;
  return adminShell({ title: 'Create the owner account', body });
}

function flash(msg         , error         )           {
  return html`${msg ? html`<p class="a-flash a-flash-ok" role="status">${L(msg)}</p>` : ''}${error ? html`<p class="a-flash a-flash-error" role="alert">${errorText(error)}</p>` : ''}`;
}

/** Error messages come from the server in English; "Not saved: …" keeps its prefix when translated. */
function errorText(error        )         {
  const m = /^Not saved: (.*)$/.exec(error);
  return m ? `${L('Not saved:')} ${L(m[1])}` : L(error);
}

// ------------------------------------------------------------------ TODAY

                            
                 
                                                                                   
                                                          
 

export function todayPage(opts   
                                                           
                                                                                       
                                                                                                              
                                             
 )         {
  const missing = opts.checklist.filter((c) => !c.done);
  const longDate = new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(parseDate(opts.today) ));
  const row = (b         , extra           = html``) => html`<li><a href="/admin/bookings/${b.id}"><strong>${b.kind === 'block' ? `${L('Blocked')}: ${b.fullName}` : b.fullName}</strong></a>
    <span class="a-muted">${unitName(b.unitId ?? b.requestedUnitId)} · ${formatDisplayDate(b.checkIn)} → ${formatDisplayDate(b.checkOut)}</span>${extra}</li>`;
  const body = html`
    ${flash(opts.flash)}
    <div class="a-title-row">
      <div><h1>${L('Today')}</h1><p class="a-muted">${longDate}</p></div>
      <div class="a-actions"><a class="a-btn" href="/admin/calendar">${icon('calendar', 16)} ${L('Open calendar')}</a><a class="a-btn a-btn-primary" href="/admin/bookings/new">${icon('plus', 16)} ${L('Add booking')}</a></div>
    </div>

    <section class="a-units">
      ${opts.units.map((u) => {
        const c = u.current;
        const state = !c ? 'free' : c.kind === 'block' ? 'blocked' : 'occupied';
        return html`<article class="a-unit a-unit-${state}">
          <h2>${unitName(u.unitId)}</h2>
          <p class="a-unit-state">${state === 'free' ? L('Free tonight') : state === 'blocked' ? L('Blocked tonight') : L('Occupied tonight')}</p>
          ${c ? html`<p><a href="/admin/bookings/${c.id}">${c.kind === 'block' ? c.fullName : c.fullName}</a><br /><span class="a-muted">${L('until')} ${formatDisplayDate(c.checkOut)}</span></p>` : ''}
          <p class="a-muted a-small">${u.next ? html`${L('Next:')} <a href="/admin/bookings/${u.next.id}">${u.next.kind === 'block' ? L('blocked') : u.next.fullName}</a> ${L('from')} ${formatDisplayDate(u.next.checkIn)}` : L('No upcoming bookings')}</p>
        </article>`;
      })}
    </section>

    <section class="a-stats">
      <a class="a-stat ${opts.counts.newRequests ? 'is-hot' : ''}" href="/admin/bookings?filter=follow-up"><strong>${opts.counts.newRequests}</strong><span>${L('New requests to answer')}</span></a>
      <a class="a-stat" href="/admin/bookings?filter=follow-up"><strong>${opts.counts['follow-up']}</strong><span>${L('Need follow-up')}</span></a>
      <a class="a-stat" href="/admin/bookings?filter=upcoming"><strong>${opts.counts.arrivingSoon}</strong><span>${L('Arriving in the next 7 days')}</span></a>
      <a class="a-stat ${opts.counts.unpaidConfirmed ? 'is-warn' : ''}" href="/admin/bookings?filter=upcoming"><strong>${opts.counts.unpaidConfirmed}</strong><span>${L('Confirmed but not fully paid')}</span></a>
    </section>

    <div class="a-grid">
      <section class="a-card"><h2>${icon('arrow', 18)} ${L('Arriving today')}</h2>
        ${opts.arrivals.length ? html`<ul class="a-list">${opts.arrivals.map((b) => row(b, html` ${statusPill(b)} ${paymentPill(b.paymentStatus)}`))}</ul>` : html`<p class="a-muted">${L('No arrivals today.')}</p>`}</section>
      <section class="a-card"><h2>${icon('door', 18)} ${L('Leaving today')}</h2>
        ${opts.departures.length ? html`<ul class="a-list">${opts.departures.map((b) => row(b))}</ul>` : html`<p class="a-muted">${L('No departures today.')}</p>`}</section>
    </div>
    <div class="a-grid">
      <section class="a-card"><h2>${icon('chat', 18)} ${L('Requests waiting for a reply')}</h2>
        ${opts.requests.length ? html`<ul class="a-list">${opts.requests.map((b) => row(b, html` ${statusPill(b)} <span class="a-muted a-small">${L('received')} ${fmtDateTime(b.createdAt)}</span>`))}</ul>` : html`<p class="a-muted">${L('All requests answered.')}</p>`}</section>
      <section class="a-card"><h2>${icon('calendar', 18)} ${L('Next 14 days')}</h2>
        ${opts.upcoming.length ? html`<ul class="a-list">${opts.upcoming.map((b) => row(b, html` ${statusPill(b)}`))}</ul>` : html`<p class="a-muted">${L('Nothing booked in the next 14 days.')}</p>`}</section>
    </div>

    ${missing.length ? html`<details class="a-card a-checklist"><summary><strong>${L('Website setup checklist')}</strong> — ${L('{n} still missing', { n: missing.length })}</summary>
        <ul>${opts.checklist.map((c) => html`<li class="${c.done ? 'done' : ''}">${c.done ? icon('check', 16) : html`<span class="a-dot"></span>`} ${c.label}${c.hint ? html` <span class="a-muted">— ${c.hint}</span>` : ''}</li>`)}</ul>
      </details>` : ''}`;
  return adminShell({ title: 'Today', body, session: opts.session, active: 'today' });
}

// ------------------------------------------------------------------ CALENDAR

export function calendarPage(opts   
                                                                                                                                              
 )         {
  const [y, m] = opts.month.split('-').map(Number);
  const first = `${opts.month}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const nextMonthFirst = addDays(first, daysInMonth);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const title = new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, 1)));
  const days = Array.from({ length: daysInMonth }, (_, i) => addDays(first, i));
  const col = (date        ) => (nightsBetween(first, date) ?? 0) + 1;

  // Each room row: confirmed stays and blocks on lane 1, open requests packed below.
  const rows = [...business.units.map((u) => u.id), null].map((unitId) => {
    const mine = opts.entries.filter((e) => (unitId ? (e.unitId ?? e.requestedUnitId) === unitId : !e.unitId && !e.requestedUnitId));
    const solid = mine.filter((e) => e.kind === 'block' || BLOCKING_STATUSES.includes(e.status));
    const open = mine.filter((e) => e.kind === 'booking' && FOLLOW_UP_STATUSES.includes(e.status));
    const lanes             = [];
    const placed = open.map((e) => {
      let lane = lanes.findIndex((ends) => ends.every((end) => end <= e.checkIn));
      if (lane === -1) { lanes.push([]); lane = lanes.length - 1; }
      lanes[lane].push(e.checkOut);
      return { e, lane: lane + 2 };
    });
    return { unitId, solid, placed, laneCount: 1 + lanes.length };
  }).filter((r) => r.unitId || r.placed.length);

  const bar = (e         , lane        ) => {
    const start = e.checkIn < first ? first : e.checkIn;
    const end = e.checkOut > nextMonthFirst ? nextMonthFirst : e.checkOut;
    const span = nightsBetween(start, end) ?? 1;
    const cls = e.kind === 'block' ? 'bar-block' : `bar-${e.status.toLowerCase()}`;
    const label = e.kind === 'block' ? `${L('Blocked')}: ${e.fullName}` : e.fullName;
    const tip = `${label} · ${formatDisplayDate(e.checkIn)} → ${formatDisplayDate(e.checkOut)} · ${e.kind === 'block' ? L('Blocked') : L(STATUS_LABELS[e.status])}`;
    return html`<a class="cal-bar ${cls} ${e.checkIn < first ? 'cut-start' : ''} ${e.checkOut > nextMonthFirst ? 'cut-end' : ''}" href="/admin/bookings/${e.id}" style="grid-column:${col(start)} / span ${span};grid-row:${lane}" title="${tip}">${label}</a>`;
  };

  const v = opts.blockForm ?? {};
  const body = html`
    ${flash(opts.flash, opts.error)}
    <div class="a-title-row">
      <h1>${L('Calendar')}</h1>
      <div class="a-actions">
        <a class="a-btn" href="/admin/calendar?month=${prev}" aria-label="${L('Previous month')}">← ${new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', month: 'short' }).format(new Date(Date.UTC(y, m - 2, 1)))}</a>
        <strong class="a-month">${title}</strong>
        <a class="a-btn" href="/admin/calendar?month=${next}" aria-label="${L('Next month')}">${new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', month: 'short' }).format(new Date(Date.UTC(y, m, 1)))} →</a>
        <a class="a-btn" href="/admin/calendar">${L('This month')}</a>
      </div>
    </div>
    <p class="a-legend">
      <span><i class="lg lg-confirmed"></i>${L('Confirmed')}</span><span><i class="lg lg-checked_in"></i>${L('Checked in')}</span>
      <span><i class="lg lg-completed"></i>${L('Completed')}</span><span><i class="lg lg-new"></i>Request (not confirmed)</span><span><i class="lg lg-block"></i>${L('Blocked')}</span>
    </p>
    <div class="cal-scroll" tabindex="0" role="region" aria-label="${L('Booking calendar')} ${title}">
      <div class="cal" style="--days:${daysInMonth}">
        <div class="cal-row cal-head">
          <div class="cal-name"></div>
          <div class="cal-track">${days.map((d) => html`<span class="cal-day ${d === opts.today ? 'is-today' : ''} ${isWeekend(d) ? 'is-weekend' : ''}"><small>${weekday(d).slice(0, 2)}</small>${Number(d.slice(8))}</span>`)}</div>
        </div>
        ${rows.map((r) => html`<div class="cal-row">
          <div class="cal-name">${r.unitId ? unitName(r.unitId) : L('Requests with no preference')}</div>
          <div class="cal-track" style="--lanes:${r.laneCount}">
            ${days.map((d, i) => html`<span class="cal-bg ${d === opts.today ? 'is-today' : ''} ${isWeekend(d) ? 'is-weekend' : ''}" style="grid-column:${i + 1};grid-row:1 / span ${r.laneCount}"></span>`)}
            ${r.solid.map((e) => bar(e, 1))}
            ${r.placed.map((p) => bar(p.e, p.lane))}
          </div>
        </div>`)}
      </div>
    </div>
    <p class="a-muted a-small">${L('Tap a bar to open it. A guest leaving on a day and another arriving the same day is allowed. Requests do not block dates until you confirm them.')}</p>

    <section class="a-card" id="block">
      <h2>${L('Block dates')}</h2>
      <p class="a-muted">${L('Close a room for some nights — for family use, cleaning or repairs. Guests will see it as not available.')}</p>
      <form method="post" action="/admin/calendar/block" class="a-form a-form-grid">
        ${csrfField(opts.session)}
        <label>${L('Room')}<select name="unitId" required>${business.units.map((u) => html`<option value="${u.id}" ${v.unitId === u.id ? html`selected` : ''}>${unitName(u.id)}</option>`)}</select></label>
        <label>${L('First night closed')}<input type="date" name="from" required value="${v.from ?? ''}" /></label>
        <label>${L('Last night closed')}<input type="date" name="to" required value="${v.to ?? ''}" /></label>
        <label>Reason (only the team sees this)<input name="reason" maxlength="120" placeholder="${L('e.g. Family visit, painting')}" value="${v.reason ?? ''}" /></label>
        <div><button class="a-btn a-btn-primary" type="submit">${L('Block these dates')}</button></div>
      </form>
    </section>`;
  return adminShell({ title: `${L('Calendar')} · ${title}`, body, session: opts.session, active: 'calendar' });
}

// ------------------------------------------------------------------ BOOKINGS LIST

function bookingRow(b         , today        )           {
  const n = nightsBetween(b.checkIn, b.checkOut) ?? 0;
  const ageHours = (Date.now() - new Date(b.createdAt).getTime()) / 3_600_000;
  const overdue = b.status === 'NEW' && ageHours > 24;
  const arriving = b.status === 'CONFIRMED' && b.checkIn >= today && b.checkIn <= addDays(today, 7);
  return html`<tr>
    <td><a class="a-ref" href="/admin/bookings/${b.id}">${b.reference}</a>${b.source === 'admin' ? html`<span class="a-tag">${L('added by team')}</span>` : ''}</td>
    <td><strong>${b.fullName}</strong><br /><span class="a-muted">${b.phone}</span></td>
    <td>${unitName(b.unitId ?? b.requestedUnitId)}</td>
    <td>${formatDisplayDate(b.checkIn)} → ${formatDisplayDate(b.checkOut)}<br /><span class="a-muted">${nightsText(n)} · ${L(b.guests === 1 ? '{n} guest' : '{n} guests', { n: b.guests })}</span></td>
    <td>${statusPill(b)} ${overdue ? html`<span class="pill pill-alert">Waiting &gt; 24h</span>` : ''} ${arriving ? html`<span class="pill pill-arriving">${L('Arrives soon')}</span>` : ''}</td>
    <td>${paymentPill(b.paymentStatus)}</td>
    <td class="a-muted">${fmtDateTime(b.createdAt)}</td>
  </tr>`;
}

export function bookingsPage(opts   
                                                                                                                                    
 )         {
  const tabs                         = [['follow-up', L('Need follow-up')], ['upcoming', L('Upcoming stays')], ['closed', L('Finished / cancelled')], ['all', L('All')]];
  const body = html`
    ${flash(opts.flash)}
    <div class="a-title-row">
      <h1>${L('Bookings')}</h1>
      <a class="a-btn a-btn-primary" href="/admin/bookings/new">${icon('plus', 16)} ${L('Add booking')}</a>
    </div>
    <nav class="a-tabs" aria-label="${L('Filter bookings')}">
      ${tabs.map(([key, label]) => html`<a href="/admin/bookings?filter=${key}" class="${opts.filter === key ? 'is-active' : ''}" ${opts.filter === key ? html`aria-current="page"` : ''}>${label} <span>${opts.counts[key]}</span></a>`)}
    </nav>
    ${opts.bookings.length
      ? html`<div class="a-table-wrap"><table class="a-table">
          <thead><tr><th>${L('Reference')}</th><th>${L('Guest')}</th><th>${L('Room')}</th><th>${L('Stay')}</th><th>${L('Status')}</th><th>${L('Payment')}</th><th>${L('Received')}</th></tr></thead>
          <tbody>${opts.bookings.map((b) => bookingRow(b, opts.today))}</tbody>
        </table></div>`
      : html`<p class="a-empty">${L('Nothing here right now.')}</p>`}`;
  return adminShell({ title: 'Bookings', body, session: opts.session, active: 'bookings' });
}

// ------------------------------------------------------------------ BOOKING DETAIL

function selectOptions                  (values              , labels                   , current   )           {
  return html`${values.map((v) => html`<option value="${v}" ${v === current ? html`selected` : ''}>${L(labels[v])}</option>`)}`;
}

export function bookingDetailPage(opts   
                                                                                                                                       
 )         {
  const b = opts.booking;
  const s = opts.session;
  const n = nightsBetween(b.checkIn, b.checkOut) ?? 0;

  if (b.kind === 'block') {
    const body = html`
      <p><a href="/admin/calendar?month=${b.checkIn.slice(0, 7)}">${L('← Calendar')}</a></p>
      ${flash(opts.flash, opts.error)}
      <h1>${L('Blocked dates')} ${statusPill(b)}</h1>
      <section class="a-card">
        <dl class="a-dl">
          <dt>${L('Room')}</dt><dd>${unitName(b.unitId)}</dd>
          <dt>${L('Closed nights')}</dt><dd>${formatDisplayDate(b.checkIn)} → ${formatDisplayDate(addDays(b.checkOut, -1))} (${nightsText(n)})</dd>
          <dt>${L('Opens again')}</dt><dd>${formatDisplayDate(b.checkOut)}</dd>
          <dt>${L('Reason')}</dt><dd>${b.fullName}</dd>
        </dl>
        ${b.status === 'CONFIRMED' ? html`<form method="post" action="/admin/bookings/${b.id}/update" class="a-actions">${csrfField(s)}<input type="hidden" name="status" value="CANCELLED" /><button class="a-btn a-btn-danger" type="submit">${L('Remove this block')}</button></form>` : html`<p class="a-muted">${L('This block was removed.')}</p>`}
      </section>`;
    return adminShell({ title: 'Blocked dates', body, session: s, active: 'calendar' });
  }

  const confirmedClash = opts.overlaps.filter((o) => BLOCKING_STATUSES.includes(o.status));
  const openClash = opts.overlaps.filter((o) => FOLLOW_UP_STATUSES.includes(o.status));
  const wa = whatsappLink(b.phone, b.lang === 'am'
    ? `ሰላም ${b.fullName.split(' ')[0]}፣ ስለ ቦታ ማስያዣ ጥያቄዎ ${b.reference} (${formatDisplayDate(b.checkIn)} – ${formatDisplayDate(b.checkOut)}) እናመሰግናለን።`
    : `Hello ${b.fullName.split(' ')[0]}, thank you for your booking request ${b.reference} (${formatDisplayDate(b.checkIn)} – ${formatDisplayDate(b.checkOut)}).`);
  const tel = telLink(b.phone);
  const unitOpts = html`<option value="" ${!b.unitId ? html`selected` : ''}>${L('— Not assigned —')}</option>${business.units.map((u) => html`<option value="${u.id}" ${b.unitId === u.id ? html`selected` : ''}>${unitName(u.id)}</option>`)}`;
  const quick = (status               , label        , cls = '') =>
    b.status === status ? '' : html`<form method="post" action="/admin/bookings/${b.id}/update">${csrfField(s)}<input type="hidden" name="status" value="${status}" /><button class="a-btn ${cls}" type="submit">${label}</button></form>`;

  const body = html`
    <p><a href="/admin/bookings">${L('← All bookings')}</a> · <a href="/admin/calendar?month=${b.checkIn.slice(0, 7)}">${L('See in calendar')}</a></p>
    ${flash(opts.flash, opts.error)}
    <div class="a-title-row"><h1>${b.reference} ${statusPill(b)} ${paymentPill(b.paymentStatus)}</h1></div>

    ${confirmedClash.length ? html`<p class="a-flash a-flash-error">${icon('info', 16)} ${L('This room already has a confirmed stay on overlapping dates')} (${confirmedClash.map((o, i) => html`${i ? ', ' : ''}<a href="/admin/bookings/${o.id}">${o.kind === 'block' ? L('blocked dates') : o.reference}</a>`)}). ${L('This request cannot be confirmed for the same room.')}</p>` : ''}
    ${openClash.length ? html`<p class="a-flash a-flash-warn">${icon('info', 16)} ${L('Other open requests want the same room on overlapping dates:')} ${openClash.map((o, i) => html`${i ? ', ' : ''}<a href="/admin/bookings/${o.id}">${o.reference}</a> (${L(STATUS_LABELS[o.status])})`)}. ${L('Only one can be confirmed.')}</p>` : ''}

    <div class="a-grid">
      <section class="a-card">
        <h2>${L('Guest')}</h2>
        <dl class="a-dl">
          <dt>${L('Name')}</dt><dd>${b.fullName}</dd>
          <dt>${L('Phone')}</dt><dd>${tel ? html`<a href="${tel}">${b.phone}</a>` : b.phone}</dd>
          <dt>${L('Email')}</dt><dd>${b.email ? html`<a href="mailto:${b.email}">${b.email}</a>` : html`<span class="a-muted">—</span>`}</dd>
          <dt>${L('Country')}</dt><dd>${b.country ?? html`<span class="a-muted">—</span>`}</dd>
          <dt>${L('Website language')}</dt><dd>${b.lang === 'am' ? 'አማርኛ (Amharic)' : 'English'}</dd>
          <dt>${L('Prefers')}</dt><dd>${b.contactMethod === 'whatsapp' ? 'WhatsApp' : b.contactMethod === 'phone' ? L('Phone call') : L('Email')}</dd>
        </dl>
        <div class="a-actions">
          ${wa ? html`<a class="a-btn" href="${wa}" target="_blank" rel="noopener noreferrer">${icon('whatsapp', 16)} WhatsApp</a>` : ''}
          ${tel ? html`<a class="a-btn" href="${tel}">${icon('phone', 16)} ${L('Call')}</a>` : ''}
          ${b.email ? html`<a class="a-btn" href="mailto:${b.email}?subject=${encodeURIComponent(`Your booking request ${b.reference}`)}">${icon('mail', 16)} ${L('Email')}</a>` : ''}
        </div>
      </section>
      <section class="a-card">
        <h2>${L('Stay')}</h2>
        <dl class="a-dl">
          <dt>${L('Check-in')}</dt><dd>${weekday(b.checkIn)} ${formatDisplayDate(b.checkIn)}</dd>
          <dt>${L('Check-out')}</dt><dd>${weekday(b.checkOut)} ${formatDisplayDate(b.checkOut)}</dd>
          <dt>${L('Length')}</dt><dd>${describeDuration(n)}</dd>
          <dt>${L('Guests')}</dt><dd>${b.guests}</dd>
          <dt>${L('Asked for')}</dt><dd>${unitName(b.requestedUnitId)}</dd>
          <dt>${L('Room')}</dt><dd>${b.unitId ? unitName(b.unitId) : html`<span class="a-muted">${L('Not assigned yet')}</span>`}</dd>
          <dt>${L('Price agreed')}</dt><dd>${b.quotedAmount !== null ? moneyText(b.quotedAmount, b.quotedCurrency) : html`<span class="a-muted">—</span>`}</dd>
          <dt>${L('Paid so far')}</dt><dd>${b.paidAmount !== null ? moneyText(b.paidAmount, b.quotedCurrency) : html`<span class="a-muted">—</span>`}</dd>
          <dt>${L('Received')}</dt><dd>${fmtDateTime(b.createdAt)} (${b.source === 'admin' ? L('added by team') : L('website')})</dd>
        </dl>
        ${b.message ? html`<h3>${L('Guest message')}</h3><p class="a-message">${b.message}</p>` : ''}
      </section>
    </div>

    <section class="a-card">
      <h2>${L('Quick actions')}</h2>
      <div class="a-actions">
        ${quick('CONTACTED', L('Mark contacted'))}
        ${quick('PENDING_PAYMENT', L('Waiting for payment'))}
        ${quick('CONFIRMED', L('Confirm booking'), 'a-btn-primary')}
        ${quick('CHECKED_IN', L('Checked in'))}
        ${quick('COMPLETED', L('Completed'))}
        ${quick('REJECTED', L('Reject'), 'a-btn-danger')}
        ${quick('CANCELLED', L('Cancel booking'), 'a-btn-danger')}
      </div>
      <p class="a-muted a-small">${L('Confirming is refused if the room already has a confirmed stay or blocked dates on the same nights.')}</p>
    </section>

    <section class="a-card a-receipt-card">
      <h2>${icon('mail', 18)} ${L('Receipt for the guest')}</h2>
      ${RECEIPT_STATUSES.includes(b.status)
        ? html`<p class="a-muted">${L('Print it, or save it as a PDF and send it to the guest by WhatsApp, Telegram or email.')}</p>
          ${b.quotedAmount === null ? html`<p class="a-flash a-flash-warn">${icon('info', 16)} ${L('Tip: add the agreed price and the amount paid below first, so they appear on the receipt.')}</p>` : ''}
          <div class="a-actions">
            <a class="a-btn a-btn-primary" href="/admin/bookings/${b.id}/receipt?lang=${b.lang}">${L('Open receipt')} · ${b.lang === 'am' ? 'አማርኛ' : 'English'}</a>
            <a class="a-btn" href="/admin/bookings/${b.id}/receipt?lang=${b.lang === 'am' ? 'en' : 'am'}">${b.lang === 'am' ? 'English' : 'አማርኛ'}</a>
          </div>`
        : html`<p class="a-muted">${L('A receipt can be made once the booking is confirmed. This keeps guests from receiving a confirmation for a stay that is not confirmed.')}</p>`}
    </section>

    <section class="a-card">
      <h2>${L('Change details')}</h2>
      <form method="post" action="/admin/bookings/${b.id}/update" class="a-form a-form-grid">
        ${csrfField(s)}
        <label>${L('Booking status')}<select name="status">${selectOptions(BOOKING_STATUSES, STATUS_LABELS, b.status)}</select></label>
        <label>${L('Payment')}<select name="paymentStatus">${selectOptions(PAYMENT_STATUSES, PAYMENT_LABELS, b.paymentStatus)}</select></label>
        <label>${L('Room')}<select name="unitId">${unitOpts}</select></label>
        <label>${L('Check-in')}<input type="date" name="checkIn" value="${b.checkIn}" required /></label>
        <label>${L('Check-out')}<input type="date" name="checkOut" value="${b.checkOut}" required /></label>
        <label>${L('Guests')}<input type="number" name="guests" min="1" max="30" value="${b.guests}" required /></label>
        <label>${L('Price agreed')}<input name="quotedAmount" type="number" min="0" step="any" value="${b.quotedAmount ?? ''}" placeholder="${L('e.g. 3500')}" /></label>
        <label>${L('Amount paid so far')}<input name="paidAmount" type="number" min="0" step="any" value="${b.paidAmount ?? ''}" placeholder="${L('e.g. 50000')}" /></label>
        <label>${L('Currency')}<select name="quotedCurrency"><option value="">—</option><option value="ETB" ${b.quotedCurrency === 'ETB' ? html`selected` : ''}>ETB</option><option value="USD" ${b.quotedCurrency === 'USD' ? html`selected` : ''}>USD</option></select></label>
        <div><button class="a-btn a-btn-primary" type="submit">${L('Save changes')}</button></div>
      </form>
    </section>

    <div class="a-grid">
      <section class="a-card">
        <h2>${L('Team notes')}</h2>
        <p class="a-muted a-small">${L('Only the team sees these.')}</p>
        <form method="post" action="/admin/bookings/${b.id}/notes" class="a-form">
          ${csrfField(s)}
          <textarea name="body" rows="3" required maxlength="4000" placeholder="${L('e.g. Called guest, will send deposit on Monday.')}"></textarea>
          <button class="a-btn" type="submit">${L('Add note')}</button>
        </form>
        <ul class="a-log">${opts.notes.map((note) => html`<li><p>${note.body}</p><span class="a-muted a-small">${note.author} · ${fmtDateTime(note.createdAt)}</span></li>`)}</ul>
      </section>
      <section class="a-card">
        <h2>${L('History')}</h2>
        <ul class="a-log">${opts.history.map((h) => html`<li><p>${h.change}</p><span class="a-muted a-small">${h.actor} · ${fmtDateTime(h.createdAt)}</span></li>`)}</ul>
      </section>
    </div>`;
  return adminShell({ title: b.reference, body, session: s, active: 'bookings' });
}

export function newBookingPage(opts                                                                                                           )         {
  const v = opts.values;
  const err = (k        ) => (opts.errors[k] ? html`<span class="a-err">${opts.errors[k]}</span>` : '');
  const field = (name        , label        , type = 'text', extra           = html``) =>
    html`<label>${label}<input name="${name}" type="${type}" value="${v[name] ?? ''}" ${extra} />${err(name)}</label>`;
  const body = html`
    <p><a href="/admin/bookings">${L('← All bookings')}</a></p>
    <h1>${L('Add a booking')}</h1>
    <p class="a-muted">${L('For bookings made by phone, WhatsApp or in person — so the website calendar stays correct.')}</p>
    ${flash(undefined, opts.error)}
    <form method="post" action="/admin/bookings/new" class="a-card a-form a-form-grid">
      ${csrfField(opts.session)}
      ${field('fullName', L('Guest full name'), 'text', html`required`)}
      ${field('phone', L('Phone (with country code)'), 'tel', html`required placeholder="+251…"`)}
      ${field('email', L('Email (optional)'), 'email')}
      ${field('country', L('Country (optional)'))}
      <label>${L('Room')}<select name="unitId" required>${business.units.map((u) => html`<option value="${u.id}" ${v.unitId === u.id ? html`selected` : ''}>${unitName(u.id)}</option>`)}</select>${err('unitId')}</label>
      ${field('guests', L('Guests'), 'number', html`min="1" required`)}
      ${field('checkIn', L('Check-in'), 'date', html`required`)}
      ${field('checkOut', L('Check-out'), 'date', html`required`)}
      <label>${L('Contact by')}<select name="contactMethod">${(['whatsapp', 'phone', 'email']         ).map((m) => html`<option value="${m}" ${v.contactMethod === m ? html`selected` : ''}>${m === 'whatsapp' ? 'WhatsApp' : m === 'phone' ? L('Phone') : L('Email')}</option>`)}</select>${err('contactMethod')}</label>
      <label>${L('Booking status')}<select name="status">${selectOptions(BOOKING_STATUSES, STATUS_LABELS, (v.status                 ) || 'CONFIRMED')}</select></label>
      <label>${L('Payment')}<select name="paymentStatus">${selectOptions(PAYMENT_STATUSES, PAYMENT_LABELS, (v.paymentStatus                 ) || 'UNPAID')}</select></label>
      <label class="a-span">Notes from guest (optional)<textarea name="message" rows="3">${v.message ?? ''}</textarea></label>
      <div><button class="a-btn a-btn-primary" type="submit">${L('Save booking')}</button></div>
    </form>`;
  return adminShell({ title: 'Add booking', body, session: opts.session, active: 'bookings' });
}

// ------------------------------------------------------------------ PHOTOS

export function photosPage(opts   
                                                                                                                                                     
 )         {
  const s = opts.session;
  const body = html`
    <h1>${L('Photos')}</h1>
    <p class="a-muted">${L('Each room has five photo spaces. Tap')} <strong>${L('Upload')}</strong> ${L('under a space and choose a photo from your phone or computer — it appears on the website straight away. Uploading again replaces the photo. Large photos are made smaller automatically.')}</p>
    ${flash(opts.flash, opts.error)}
    <p class="a-flash a-flash-error" data-upload-error role="alert" hidden></p>
    ${opts.places.map((place) => html`<section class="a-card" id="place-${place.id}">
      <h2>${place.label}</h2>
      <ul class="a-slots">${place.kinds.map((kind) => {
        const photo = place.photos.find((p) => p.kind === kind);
        return html`<li class="a-slot ${photo ? 'has-photo' : ''}">
          <div class="a-slot-img">${photo ? html`<img src="${photo.src}" alt="" loading="lazy" />` : html`${icon('camera', 26)}<span>${L('No photo yet')}</span>`}</div>
          <strong>${L(PHOTO_KIND_LABELS[kind])}</strong>
          <p class="a-muted a-small" data-progress="${place.id}-${kind}" hidden></p>
          <div class="a-photo-actions">
            <label class="a-btn a-btn-sm ${photo ? '' : 'a-btn-primary'} a-upload">${photo ? L('Replace') : L('Upload')}
              <input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${place.id}" data-kind="${kind}" />
            </label>
            ${photo ? html`<form method="post" action="/admin/photos/${place.id}/${kind}/delete" data-confirm-delete>${csrfField(s)}<button class="a-btn a-btn-sm a-btn-danger" type="submit">${L('Delete')}</button></form>` : ''}
          </div>
        </li>`;
      })}</ul>
    </section>`)}
    <script type="application/json" id="admin-data">{"csrf":"${s.csrf}"}</script>`;
  return adminShell({ title: 'Photos', body, session: s, active: 'photos' });
}

// ------------------------------------------------------------------ TEAM

export function teamPage(opts                                                                                                                                       )         {
  const s = opts.session;
  const v = opts.form ?? {};
  const body = html`
    <h1>${L('Team')}</h1>
    <p class="a-muted">${L('Give each person in your team their own login.')} <strong>${L('Owners')}</strong> ${L('can do everything, including managing the team.')} <strong>${L('Team members')}</strong> ${L('can manage bookings, the calendar and photos.')}</p>
    ${flash(opts.flash, opts.error)}
    <div class="a-table-wrap"><table class="a-table">
      <thead><tr><th>${L('Name')}</th><th>${L('Username')}</th><th>${L('Role')}</th><th>${L('Status')}</th><th>${L('Actions')}</th></tr></thead>
      <tbody>
        ${opts.owner ? html`<tr><td><strong>${opts.owner.displayName}</strong></td><td>${opts.owner.username}</td><td>${L('Owner')}</td><td><span class="pill pill-confirmed">${L('Main owner')}</span></td><td class="a-muted a-small">${L('Set up in the .env file on the server')}</td></tr>` : ''}
        ${opts.users.map((u) => html`<tr>
          <td><strong>${u.displayName}</strong></td><td>${u.username}</td><td>${u.role === 'owner' ? L('Owner') : L('Team member')}</td>
          <td>${u.active ? html`<span class="pill pill-confirmed">${L('Active')}</span>` : html`<span class="pill pill-cancelled">${L('Switched off')}</span>`}</td>
          <td><div class="a-actions">
            <form method="post" action="/admin/team/${u.id}/active">${csrfField(s)}<input type="hidden" name="active" value="${u.active ? '0' : '1'}" /><button class="a-btn a-btn-sm ${u.active ? 'a-btn-danger' : ''}" type="submit">${u.active ? L('Switch off') : L('Switch on')}</button></form>
            <form method="post" action="/admin/team/${u.id}/role">${csrfField(s)}<input type="hidden" name="role" value="${u.role === 'owner' ? 'staff' : 'owner'}" /><button class="a-btn a-btn-sm" type="submit">${u.role === 'owner' ? L('Make team member') : L('Make owner')}</button></form>
            <form method="post" action="/admin/team/${u.id}/password" class="a-inline-form">${csrfField(s)}<input type="password" name="password" minlength="12" required placeholder="${L('New password (12+ characters)')}" autocomplete="new-password" /><button class="a-btn a-btn-sm" type="submit">${L('Set password')}</button></form>
          </div></td>
        </tr>`)}
      </tbody>
    </table></div>

    <section class="a-card">
      <h2>${L('Add a team member')}</h2>
      <form method="post" action="/admin/team" class="a-form a-form-grid">
        ${csrfField(s)}
        <label>${L('Name')}<input name="displayName" required maxlength="60" value="${v.displayName ?? ''}" placeholder="${L('e.g. Hanna')}" /></label>
        <label>${L('Username')}<input name="username" required pattern="[A-Za-z0-9._\\-]{3,32}" value="${v.username ?? ''}" placeholder="${L('e.g. hanna')}" autocomplete="off" /></label>
        <label>${L('Role')}<select name="role"><option value="staff" ${v.role !== 'owner' ? html`selected` : ''}>${L('Team member')}</option><option value="owner" ${v.role === 'owner' ? html`selected` : ''}>${L('Owner')}</option></select></label>
        <label>Password (12+ characters)<input type="password" name="password" minlength="12" required autocomplete="new-password" /></label>
        <div><button class="a-btn a-btn-primary" type="submit">${L('Add person')}</button></div>
      </form>
      <p class="a-muted a-small">${L('Give the password to the person privately. They can change it under "My account".')}</p>
    </section>`;
  return adminShell({ title: 'Team', body, session: s, active: 'team' });
}

export function accountPage(opts                                                           )         {
  const s = opts.session;
  const body = html`
    <h1>${L('My account')}</h1>
    ${flash(opts.flash, opts.error)}
    <section class="a-card a-narrow-left">
      <dl class="a-dl"><dt>${L('Name')}</dt><dd>${s.user.displayName}</dd><dt>${L('Username')}</dt><dd>${s.user.username}</dd><dt>${L('Role')}</dt><dd>${s.user.role === 'owner' ? L('Owner') : L('Team member')}</dd></dl>
      ${s.user.fromEnv
        ? html`<p class="a-muted">${L('This is the main owner account. Its password is set in the')} <code>.env</code> ${L('file on the server (see README → "Set up the admin login").')}</p>`
        : html`<h2>${L('Change my password')}</h2>
          <form method="post" action="/admin/account/password" class="a-form">
            ${csrfField(s)}
            <label>${L('Current password')}<input type="password" name="current" required autocomplete="current-password" /></label>
            <label>New password (12+ characters)<input type="password" name="password" minlength="12" required autocomplete="new-password" /></label>
            <button class="a-btn a-btn-primary" type="submit">${L('Change password')}</button>
          </form>
          <p class="a-muted a-small">${L('Changing your password signs you out on all other devices.')}</p>`}
    </section>`;
  return adminShell({ title: 'My account', body, session: s, active: 'account' });
}

// ------------------------------------------------------------------ RECEIPT

/** Everything the receipt needs, in both languages. The browser (admin-public/receipt.js) builds the page and the PDF from it. */
export function receiptInput(b         , issued        , lang             ) {
  const unit = business.units.find((u) => u.id === (b.unitId ?? b.requestedUnitId));
  const loc = unit ? business.locations.find((l) => l.id === unit.locationId) : undefined;
  const both = (t         ) => ({ en: tr(t         , 'en'), am: tr(t         , 'am') });
  return {
    lang,
    issued,
    logoSvg: logoIconSvg(),
    business: {
      name: siteName(),
      phone: [business.contact.phone, business.contact.phone2].filter(Boolean).join(' / ') || null,
      whatsapp: business.contact.whatsapp,
      email: business.contact.email,
      checkInTime: business.policies.checkInTime,
      checkOutTime: business.policies.checkOutTime,
    },
    booking: {
      reference: b.reference, status: b.status, kind: b.kind, fullName: b.fullName, phone: b.phone, email: b.email,
      unitName: unit ? both(unit.name) : { en: unitName(null), am: unitName(null) },
      location: loc ? both(loc.name) : null,
      address: loc?.addressLine ?? null,
      checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests,
      quotedAmount: b.quotedAmount, quotedCurrency: b.quotedCurrency, paidAmount: b.paidAmount, paymentStatus: b.paymentStatus,
    },
  };
}

export function receiptPage(opts                                                                                 )         {
  const b = opts.booking;
  const lang = opts.lang === 'am' || opts.lang === 'en' ? opts.lang : b.lang;
  const back = html`<p class="a-noprint"><a href="/admin/bookings/${b.id}">← ${L('Back to booking')} ${b.reference}</a></p>`;
  if (!RECEIPT_STATUSES.includes(b.status)) {
    const body = html`${back}<section class="a-card a-narrow-left"><h1>${L('Receipt')}</h1>
      <p>${L('A receipt can be made once the booking is confirmed. This keeps guests from receiving a confirmation for a stay that is not confirmed.')}</p></section>`;
    return adminShell({ title: L('Receipt'), body, session: opts.session, active: 'bookings' });
  }
  const json = JSON.stringify(receiptInput(b, opts.today, lang)).replace(/</g, '\\u003c');
  const body = html`${back}
    <div class="a-title-row a-noprint">
      <div><h1>${L('Receipt')} · ${b.reference}</h1>
      <p class="a-muted">${L('Choose the language for the guest, then print it or save it as a PDF to send.')}</p></div>
    </div>
    <div class="a-card a-receipt-tools a-noprint">
      <nav class="a-seg" aria-label="${L('Receipt language')}">
        <a href="/admin/bookings/${b.id}/receipt?lang=en" ${lang === 'en' ? html`aria-current="true"` : ''}>English</a>
        <a href="/admin/bookings/${b.id}/receipt?lang=am" lang="am" ${lang === 'am' ? html`aria-current="true"` : ''}>አማርኛ</a>
      </nav>
      <div class="a-actions">
        <button type="button" class="a-btn a-btn-primary" data-receipt-pdf>${icon('arrow', 16)} ${L('Download PDF')}</button>
        <button type="button" class="a-btn" data-receipt-share hidden>${icon('whatsapp', 16)} ${L('Send to guest')}</button>
        <button type="button" class="a-btn" data-receipt-print>${L('Print')}</button>
      </div>
      <p class="a-muted a-small" data-receipt-status role="status"></p>
    </div>
    <div class="rc-wrap" data-receipt-view><p class="a-muted">${L('Loading the receipt…')}</p></div>
    <script type="application/json" id="receipt-input">${raw(json)}</script>
    <script type="application/json" id="receipt-text">${raw(JSON.stringify({ making: L('Making the PDF…'), ready: L('PDF saved. You can now send it to the guest.'), failed: L('Could not make the PDF on this device. Use Print and choose "Save as PDF" instead.'), shareText: L('Your booking receipt') }).replace(/</g, '\\u003c'))}</script>`;
  return adminShell({ title: `${L('Receipt')} ${b.reference}`, body, session: opts.session, active: 'bookings', scripts: ['/receipt.js?v=1'] });
}

// ------------------------------------------------------------------ TELEGRAM (owners)

export function telegramPage(opts   
                                                                                                        
                                                                                        
 )         {
  const s = opts.session;
  const steps = html`<ol class="a-steps">
    <li>${L('In Telegram, open @BotFather, send /newbot and follow the questions. Copy the token it gives you.')}</li>
    <li>${L('In your hosting settings (Render or Vercel → Environment), add TELEGRAM_BOT_TOKEN with that token, then redeploy.')}</li>
    <li>${L('Add your new bot to your team\'s Telegram group (or just send the bot a message).')}</li>
    <li>${L('Come back here, tap "Find my group" and choose it.')}</li>
  </ol>`;
  const body = html`
    <h1>Telegram</h1>
    <p class="a-muted">${L('Every new booking request from the website is sent straight to your Telegram group, with the guest\'s name, phone, room, dates and a button to open it in the admin.')}</p>
    ${flash(opts.flash, opts.error)}
    <section class="a-card">
      <h2>${L('Status')}</h2>
      <dl class="a-dl">
        <dt>${L('Bot token')}</dt><dd>${opts.tokenOk ? html`<span class="pill pill-confirmed">${L('Set')}</span>` : html`<span class="pill pill-cancelled">${L('Missing')}</span>`}</dd>
        <dt>${L('Sends to')}</dt><dd>${opts.chat ? html`<strong>${opts.chat.title}</strong>` : html`<span class="a-muted">${L('No group chosen yet')}</span>`}</dd>
      </dl>
      ${opts.tokenOk ? html`<div class="a-actions">
        <form method="post" action="/admin/telegram/find">${csrfField(s)}<button class="a-btn ${opts.chat ? '' : 'a-btn-primary'}" type="submit">${L('Find my group')}</button></form>
        ${opts.chat ? html`<form method="post" action="/admin/telegram/test">${csrfField(s)}<button class="a-btn a-btn-primary" type="submit">${L('Send a test message')}</button></form>` : ''}
        ${opts.chat && !opts.fromEnv ? html`<form method="post" action="/admin/telegram/stop">${csrfField(s)}<button class="a-btn a-btn-danger" type="submit">${L('Stop sending')}</button></form>` : ''}
      </div>` : ''}
      ${opts.fromEnv ? html`<p class="a-muted a-small">${L('The group is fixed by TELEGRAM_CHAT_ID in the hosting settings.')}</p>` : ''}
    </section>
    ${opts.chats ? html`<section class="a-card">
      <h2>${L('Choose where booking requests go')}</h2>
      ${opts.chats.length ? html`<ul class="a-list">${opts.chats.map((c) => html`<li class="a-chat">
          <span><strong>${c.title}</strong> <span class="a-muted a-small">${c.type === 'private' ? L('Person') : L('Group')}</span></span>
          <form method="post" action="/admin/telegram/use">${csrfField(s)}<input type="hidden" name="chatId" value="${c.id}" /><input type="hidden" name="title" value="${c.title}" />
            <button class="a-btn a-btn-primary a-btn-sm" type="submit">${L('Send booking requests here')}</button></form>
        </li>`)}</ul>`
        : html`<p>${L('No groups found yet. Add the bot to your group (or send it a message), wait a few seconds, then tap "Find my group" again.')}</p>`}
    </section>` : ''}
    <section class="a-card">
      <h2>${L('How to set it up')}</h2>
      ${steps}
    </section>`;
  return adminShell({ title: 'Telegram', body, session: s, active: 'telegram' });
}
