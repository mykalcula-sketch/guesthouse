// Generated from src/views/layout.ts by npm run build:vercel — edit the file in src/, not this one.
import { monthlyEtb } from '../lib/pricing.js';
                                               
import { whatsappDigits } from '../lib/contact.js';
import { html, jsonForScript,               } from '../lib/html.js';
import { bookingSection } from './sections/booking.js';
import { contactSection, faqSection, floatingWhatsapp, footer } from './sections/contact.js';
import { header, hero } from './sections/header.js';
import { unitsSection } from './sections/units.js';
import { siteContext,                  } from './site.js';

// Fraunces + Atkinson Hyperlegible for Latin text; Noto Sans Ethiopic (clear, upright) for Amharic.
const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap';

function structuredData(ctx             )           {
  // Only published once the real name is set — no invented data, ratings or reviews.
  const { b } = ctx;
  if (!b.name) return html``;
  const data                          = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: b.name,
    description: ctx.x(b.seoDescription),
    address: { '@type': 'PostalAddress', addressLocality: 'Addis Ababa', addressCountry: 'ET' },
  };
  if (b.siteUrl) data.url = b.siteUrl;
  if (b.contact.phone) data.telephone = b.contact.phone;
  if (b.contact.email) data.email = b.contact.email;
  return html`<script type="application/ld+json">${jsonForScript(data)}</script>`;
}

export function documentShell(ctx             , opts                                                                                                                         )         {
  const { b } = ctx;
  const base = b.siteUrl ? b.siteUrl.replace(/\/$/, '') : null;
  const canonical = base ? `${base}${opts.path}` : null;
  const ogImage = base ? `${base}/og-image.jpg` : '/og-image.jpg';
  const noindex = opts.noindex || ctx.showPlaceholders || !b.name;
  return `<!doctype html>${html`<html lang="${ctx.lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${opts.title}</title>
  <meta name="description" content="${opts.description}" />
  ${noindex ? html`<meta name="robots" content="noindex, nofollow" />` : ''}
  ${canonical ? html`<link rel="canonical" href="${canonical}" />` : ''}
  ${base ? html`<link rel="alternate" hreflang="en" href="${base}${opts.enPath}" /><link rel="alternate" hreflang="am" href="${base}${opts.amPath}" />` : ''}
  <meta name="theme-color" content="#FDFBF7" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#161412" media="(prefers-color-scheme: dark)" />
  <meta name="color-scheme" content="light dark" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${opts.title}" />
  <meta property="og:description" content="${opts.description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:locale" content="${ctx.lang === 'am' ? 'am_ET' : 'en_US'}" />
  ${canonical ? html`<meta property="og:url" content="${canonical}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="${FONTS}" />
  <link rel="stylesheet" href="/styles.css?v=11" />
  <script src="/boot.js"></script>
  ${structuredData(ctx)}
</head>
<body>
  ${opts.body}
</body>
</html>`}`;
}

/** Text the browser script needs, in the page language. */
function clientData(ctx             ) {
  const { b, t } = ctx;
  return {
    lang: ctx.lang,
    dateLocale: t.dateLocale,
    timezone: b.timezone,
    whatsapp: whatsappDigits(b.contact.whatsapp),
    units: b.units.map((u) => ({ id: u.id, name: ctx.x(u.name), maxGuests: u.maxGuests, monthly: monthlyEtb(u) })),
    currency: ctx.lang === 'am' ? 'ብር' : 'ETB',
    text: {
      availability: t.availability,
      booking: { durationEmpty: t.booking.durationEmpty, errorTitle: t.booking.errorTitle, networkError: t.booking.networkError, estimateChoose: t.booking.estimateChoose, estimateLine: t.booking.estimateLine, estimateTotal: t.booking.estimateTotal, estimateShort: t.booking.estimateShort, successEstimate: t.booking.successEstimate },
      errors: t.errors,
      duration: t.duration,
      whatsapp: t.whatsappMessage,
    },
  };
}

export function renderHome(lang       = 'en')         {
  const ctx = siteContext(lang);
  const { b, t } = ctx;
  const body = html`
  <a class="skip-link" href="#main">${t.nav.skip}</a>
  ${ctx.showPlaceholders ? html`<div class="dev-banner" role="note">${t.placeholder.banner}</div>` : ''}
  ${header(ctx, false)}
  <main id="main">
    ${hero(ctx)}
    ${unitsSection(ctx)}
    ${bookingSection(ctx)}
    ${faqSection(ctx)}
    ${contactSection(ctx)}
  </main>
  ${footer(ctx)}
  ${floatingWhatsapp(ctx)}
  <div class="mobile-cta" data-mobile-cta hidden><a href="#booking" class="btn btn-primary btn-block">${t.nav.book}</a></div>
  <script type="application/json" id="site-data">${jsonForScript(clientData(ctx))}</script>
  <script src="/app.js?v=9" defer></script>`;

  return documentShell(ctx, {
    title: `${ctx.displayName} — ${t.meta.titleSuffix}`,
    description: ctx.x(b.seoDescription),
    path: ctx.home,
    enPath: '/',
    amPath: '/am',
    body,
  });
}

export function renderNotFound(lang       = 'en')         {
  const ctx = siteContext(lang);
  const body = html`<main class="section page-narrow" id="main"><div class="container prose center">
    <p class="eyebrow">404</p><h1 class="h2">${ctx.t.meta.notFoundHeading}</h1>
    <p><a class="btn btn-primary" href="${ctx.home}">${ctx.t.meta.backHome}</a></p></div></main>`;
  return documentShell(ctx, { title: `${ctx.t.meta.notFoundTitle} — ${ctx.displayName}`, description: ctx.t.meta.notFoundTitle, path: '/404', enPath: '/', amPath: '/am', body, noindex: true });
}
