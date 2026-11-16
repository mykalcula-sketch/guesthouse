// Generated from src/views/sections/header.ts by npm run build:vercel — edit the file in src/, not this one.
import { html,               } from '../../lib/html.js';
import { icon } from '../icons.js';
import { fmt } from '../../i18n/index.js';
import { logoMark } from '../logo.js';
import { badge, heroPhoto, homeLink, picture,                  } from '../site.js';

export function brand(ctx             )           {
  return html`<a class="brand" href="${homeLink(ctx, '#home')}" aria-label="${ctx.displayName}">
    ${logoMark(44)}
    <span class="brand-text">
      <span class="brand-name">${ctx.displayName}</span>
      <span class="brand-sub">${ctx.t.brandSub}</span>
    </span>
  </a>`;
}

/** English / Amharic switch. Links to the same page in the other language. */
export function languageSwitch(ctx             )           {
  const enHref = '/';
  const amHref = '/am';
  return html`<div class="lang-switch" role="group" aria-label="${ctx.t.nav.switchLanguage}">
    <a href="${enHref}" lang="en" hreflang="en" data-lang-switch="en" ${ctx.lang === 'en' ? html`aria-current="true"` : ''}>EN</a>
    <a href="${amHref}" lang="am" hreflang="am" data-lang-switch="am" ${ctx.lang === 'am' ? html`aria-current="true"` : ''}>አማርኛ</a>
  </div>`;
}

/** Light / dark mode button. The page remembers the choice. */
export function themeToggle(ctx             )           {
  return html`<button type="button" class="theme-toggle" data-theme-toggle data-label-dark="${ctx.t.theme.toDark}" data-label-light="${ctx.t.theme.toLight}" aria-label="${ctx.t.theme.toDark}" title="${ctx.t.theme.toDark}">
    <span class="theme-icon-dark">${icon('moon', 20)}</span><span class="theme-icon-light">${icon('sun', 20)}</span>
  </button>`;
}

/** "Step 1 of 3" label used on the three booking steps. */
export function stepBadge(ctx             , n        )           {
  return html`<p class="step-badge"><span class="step-badge-num">${n}</span>${fmt(ctx.t.guide.stepOf, { n })}</p>`;
}

export function nextStep(label        , href        )           {
  return html`<p class="next-step"><a class="btn btn-soft" href="${href}">${label} ${icon('arrowDown', 18)}</a></p>`;
}

export function header(ctx             , showAmenities         )           {
  const { t } = ctx;
  const links                     = [
    ['#home', t.nav.home],
    ['#units', t.nav.units],
    ...(showAmenities ? ([['#amenities', t.nav.amenities]]                      ) : []),
    ['#faq', t.nav.faq],
    ['#contact', t.nav.contact],
  ];
  return html`<header class="site-header" data-header>
    <div class="container header-inner">
      ${brand(ctx)}
      ${!ctx.b.name ? badge(ctx) : ''}
      <nav class="nav" aria-label="Main">
        <ul class="nav-list">
          ${links.map(([href, label]) => html`<li><a href="${href}" class="nav-link">${label}</a></li>`)}
        </ul>
      </nav>
      ${languageSwitch(ctx)}
      ${themeToggle(ctx)}
      <a href="#booking" class="btn btn-primary btn-sm header-cta">${t.nav.book}</a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" data-nav-toggle>
        <span class="sr-only" data-label-open>${t.nav.openMenu}</span>
        <span class="sr-only" data-label-close hidden>${t.nav.closeMenu}</span>
        <span class="nav-toggle-icon" data-icon-open>${icon('menu', 24)}</span>
        <span class="nav-toggle-icon" data-icon-close hidden>${icon('close', 24)}</span>
      </button>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden data-mobile-menu>
      <ul>
        ${links.map(([href, label]) => html`<li><a href="${href}">${label}</a></li>`)}
      </ul>
      <div class="mobile-menu-row">${themeToggle(ctx)}<span class="mobile-theme-label">${t.theme.label}</span></div>
      <a href="#booking" class="btn btn-primary btn-block">${t.nav.book}</a>
    </div>
  </header>`;
}

/** "Unit 01 — Bole Bulbula" style options for unit dropdowns. */
export function unitOptions(ctx             , anyLabel        )           {
  return html`<option value="any" selected>${anyLabel}</option>
    ${ctx.b.units.map((u) => html`<option value="${u.id}">${ctx.x(u.name)}</option>`)}`;
}

/** Full-width photo: an upright photo on phones, a wide one on bigger screens. */
function heroPicture(ctx             )           {
  const wide = heroPhoto(ctx);
  const tall = ctx.b.hero.imageTall;
  if (!wide) return picture(ctx, null, '/illustrations/hero.svg', ctx.t.hero.illustrationAlt, { eager: true, className: 'hero-bg' });
  return html`<figure class="media hero-bg">
    <picture>
      ${tall ? html`<source media="(max-width: 760px)" srcset="${tall.small ?? tall.src} 800w, ${tall.src} 1600w" sizes="100vw" />` : ''}
      <img src="${wide.src}" ${wide.small ? html`srcset="${wide.small} 800w, ${wide.src} 1600w" sizes="100vw"` : ''} alt="${ctx.x(wide.alt)}" fetchpriority="high" decoding="async" />
    </picture>
  </figure>`;
}

export function hero(ctx             )           {
  const { t, b, x } = ctx;
  return html`<section id="home" class="hero" aria-labelledby="hero-title">
    <div class="hero-photo">
      ${heroPicture(ctx)}
      <div class="hero-shade" aria-hidden="true"></div>
      <div class="container hero-inner">
        <h1 id="hero-title" class="display">${x(b.hero.headline)}</h1>
        <div class="hero-actions">
          <a href="#plan" class="btn btn-primary btn-lg" data-focus-target="hero-checkin">${icon('calendar', 18)} ${t.hero.primaryCta}</a>
          <a href="#units" class="btn btn-light btn-lg">${t.hero.secondaryCta} ${icon('arrow', 18)}</a>
        </div>
      </div>
    </div>

    <div class="container">
      <form class="search-card reveal" id="plan" data-search-form novalidate aria-labelledby="plan-title">
        <h2 id="plan-title" class="search-title">${t.hero.searchTitle}</h2>
        <div class="search-fields">
          <div class="field">
            <label for="hero-checkin">${t.hero.checkIn}</label>
            <input type="date" id="hero-checkin" name="checkIn" required />
            <p class="field-error" data-error-for="checkIn" hidden></p>
          </div>
          <div class="field">
            <label for="hero-checkout">${t.hero.checkOut}</label>
            <input type="date" id="hero-checkout" name="checkOut" required />
            <p class="field-error" data-error-for="checkOut" hidden></p>
          </div>
          <div class="field field-narrow">
            <label for="hero-guests">${t.hero.guests}</label>
            <input type="number" id="hero-guests" name="guests" min="1" max="30" step="1" value="2" inputmode="numeric" required />
            <p class="field-error" data-error-for="guests" hidden></p>
          </div>
          <div class="field">
            <label for="hero-unit">${t.hero.unit} <span class="optional">(${t.hero.optional})</span></label>
            <select id="hero-unit" name="unitId">${unitOptions(ctx, t.hero.anyUnit)}</select>
            <p class="field-error" data-error-for="unitId" hidden></p>
          </div>
          <button type="submit" class="btn btn-primary search-submit" data-label-busy="${t.hero.searching}">${t.hero.search}</button>
        </div>
        <div class="search-results" data-search-results aria-live="polite" hidden></div>
      </form>
    </div>
  </section>`;
}
