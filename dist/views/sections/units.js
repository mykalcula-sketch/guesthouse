// Generated from src/views/sections/units.ts by npm run build:vercel — edit the file in src/, not this one.
                                                        
import { fmt } from '../../i18n/index.js';
import { isHttpsUrl } from '../../lib/contact.js';
import { html,               } from '../../lib/html.js';
import { configuredRates, formatMoney, headlineRates, monthlyEtb,                 } from '../../lib/pricing.js';
import { icon } from '../icons.js';
import { badge, picture, unitGallery, unitIllustrationSrc, unitPhotos,                  } from '../site.js';

const CARD_CHIPS = 4;

function periodLabel(ctx             , p            )         {
  return p === 'nightly' ? ctx.t.units.perNight : p === 'weekly' ? ctx.t.units.perWeek : ctx.t.units.perMonth;
}

function unitAmenities(ctx             , unit            ) {
  return ctx.b.amenities.filter((a) => a.status === 'available' && unit.amenityIds.includes(a.id));
}

function locationOf(ctx             , unit            ) {
  return ctx.b.locations.find((l) => l.id === unit.locationId) ?? null;
}

/** Only the facts the owner has given — nothing "to be confirmed" is shown. */
function specs(ctx             , unit            )                                                                   {
  const t = ctx.t.units;
  const out                                                                   = [];
  if (unit.bedrooms !== null) out.push({ icon: 'door', label: t.bedrooms, value: String(unit.bedrooms) });
  if (unit.bathrooms !== null) out.push({ icon: 'bath', label: t.bathrooms, value: String(unit.bathrooms) });
  if (unit.livingRooms !== null) out.push({ icon: 'sofa', label: t.livingRoom, value: String(unit.livingRooms) });
  if (unit.kitchen) out.push({ icon: 'kitchen', label: t.kitchenLabel, value: ctx.x(unit.kitchen) });
  if (unit.guestsLabel) out.push({ icon: 'users', label: t.guests, value: ctx.x(unit.guestsLabel) });
  if (unit.floor) out.push({ icon: 'home', label: t.floor, value: ctx.x(unit.floor) });
  if (unit.beds) out.push({ icon: 'bed', label: t.beds, value: ctx.x(unit.beds), wide: true });
  return out;
}

function priceBlock(ctx             , unit            )           {
  const monthly = monthlyEtb(unit);
  if (monthly) {
    return html`<div class="price price-monthly">
      <p class="price-main"><strong>${formatMoney(monthly, 'ETB', ctx.lang)}</strong><span class="price-per">/ ${ctx.t.units.perMonth}</span></p>
    </div>`;
  }
  const rates = headlineRates(unit);
  if (!rates.length) return html`<p class="price price-quote">${icon('chat', 16)} ${ctx.t.units.pricing}</p>`;
  return html`<p class="price">
    <span class="price-from">${ctx.t.units.from}</span>
    ${rates.map((r, i) => html`${i ? html`<span class="price-sep">·</span>` : ''}<strong>${formatMoney(r.amount, r.currency)}</strong><span class="price-per">/ ${periodLabel(ctx, r.period)}</span>`)}
  </p>`;
}

function unitCard(ctx             , unit            , index        )           {
  const { t } = ctx;
  const name = ctx.x(unit.name);
  const amenities = unitAmenities(ctx, unit);
  const photos = unitPhotos(ctx, unit);
  const extra = amenities.length - CARD_CHIPS;
  return html`<article class="unit-card reveal" style="--delay:${index * 90}ms" aria-labelledby="unit-${unit.id}-title">
    <div class="unit-media ${photos.length > 1 ? 'card-show' : ''}" ${photos.length > 1 ? html`data-card-show data-open-dialog="dialog-${unit.id}" data-offset="${index}"` : ''}>
      ${photos.length > 1
        ? html`${photos.map((p, i) => i === 0
            ? html`<img class="cs-img is-active" src="${p.small ?? p.src}" alt="${ctx.x(p.alt)}" loading="lazy" decoding="async" />`
            : html`<img class="cs-img" data-src="${p.small ?? p.src}" alt="" aria-hidden="true" decoding="async" />`)}`
        : picture(ctx, photos[0], unitIllustrationSrc(unit), fmt(t.units.illustrationAlt, { unit: name }))}
      ${!photos.length && ctx.showPlaceholders ? html`<span class="photo-hint">${icon('camera', 15)} ${t.placeholder.photoSlot}</span>` : ''}
      ${photos.length > 1 ? html`<span class="photo-count">${icon('camera', 15)} ${photos.length}</span>` : ''}
    </div>
    <div class="unit-body">
      <div class="unit-head">
        <h3 id="unit-${unit.id}-title" class="unit-title">${name}</h3>
        ${unit.isSampleContent ? badge(ctx, 'sample') : ''}
      </div>
      <p class="unit-desc">${ctx.x(unit.shortDescription)}</p>
      <dl class="unit-specs">
        ${specs(ctx, unit).map((s) => html`<div class="${s.wide ? 'wide' : ''}"><dt>${icon(s.icon, 17)}<span>${s.label}</span></dt><dd>${s.value}</dd></div>`)}
      </dl>
      ${amenities.length ? html`<ul class="chips" aria-label="${t.units.amenities}">
        ${amenities.slice(0, CARD_CHIPS).map((a) => html`<li class="chip">${icon(a.icon, 14)}${ctx.x(a.label)}</li>`)}
        ${extra > 0 ? html`<li class="chip chip-more">+${extra}</li>` : ''}
      </ul>` : ''}
      <div class="unit-foot">
        ${priceBlock(ctx, unit)}
        <div class="unit-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-open-dialog="dialog-${unit.id}">${t.units.details}</button>
          <a href="#booking" class="btn btn-primary btn-sm" data-request-unit="${unit.id}">${t.units.request}</a>
        </div>
      </div>
    </div>
  </article>`;
}

/**
 * Photos in "View details": an automatic slideshow (no captions) with arrows, dots, swipe
 * and a pause button. Without photos: the drawing, plus labelled photo spaces in development.
 */
function gallery(ctx             , unit            )           {
  const { t } = ctx;
  const name = ctx.x(unit.name);
  const photos = unitPhotos(ctx, unit);
  if (!photos.length) {
    const missing = unitGallery(ctx, unit);
    return html`<div class="dialog-gallery single">${picture(ctx, null, unitIllustrationSrc(unit), fmt(t.units.illustrationAlt, { unit: name }))}</div>
      ${ctx.showPlaceholders ? html`<div class="photo-slots" aria-hidden="true">
        ${missing.map((s) => html`<div class="photo-slot">${icon('camera', 20)}<strong>${s.label}</strong></div>`)}
      </div><p class="photo-slots-hint">${fmt(t.placeholder.photoHint, { unit: name })}</p>` : ''}`;
  }
  if (photos.length === 1) return html`<div class="dialog-gallery single">${picture(ctx, photos[0], unitIllustrationSrc(unit), name)}</div>`;
  const total = photos.length;
  return html`<div class="slideshow" data-slideshow role="region" aria-roledescription="carousel" aria-label="${t.units.gallery}" tabindex="0"
    data-label-open="${t.units.openGallery}" data-label-close="${t.units.closeGallery}" data-label-prev="${t.units.prevPhoto}" data-label-next="${t.units.nextPhoto}">
    <div class="ss-slides">
      ${photos.map((p, i) => html`<div class="ss-slide ${i === 0 ? 'is-active' : ''}" role="group" aria-roledescription="slide" aria-label="${fmt(t.units.photoN, { n: i + 1, total })}" ${i ? html`aria-hidden="true"` : ''}>${picture(ctx, p, unitIllustrationSrc(unit), name)}</div>`)}
    </div>
    <button type="button" class="ss-btn ss-prev" data-ss-prev aria-label="${t.units.prevPhoto}">${icon('chevron', 22)}</button>
    <button type="button" class="ss-btn ss-next" data-ss-next aria-label="${t.units.nextPhoto}">${icon('chevron', 22)}</button>
    <div class="ss-bar">
      <button type="button" class="ss-pause" data-ss-pause aria-label="${t.units.pauseSlides}" data-label-pause="${t.units.pauseSlides}" data-label-play="${t.units.playSlides}">
        <span class="ss-i-pause">${icon('pause', 16)}</span><span class="ss-i-play">${icon('play', 16)}</span>
      </button>
      <div class="ss-dots">${photos.map((_, i) => html`<button type="button" data-ss-go="${i}" aria-label="${fmt(t.units.photoN, { n: i + 1, total })}" ${i === 0 ? html`aria-current="true"` : ''}></button>`)}</div>
      <button type="button" class="ss-pause ss-expand" data-ss-open aria-label="${t.units.openGallery}">${icon('expand', 16)}</button>
    </div>
  </div>`;
}

function unitDialog(ctx             , unit            )           {
  const { t } = ctx;
  const name = ctx.x(unit.name);
  const amenities = unitAmenities(ctx, unit);
  const rates = configuredRates(unit);
  const loc = locationOf(ctx, unit);
  const p = ctx.b.policies;
  return html`<dialog class="unit-dialog" id="dialog-${unit.id}" aria-labelledby="dialog-${unit.id}-title">
    <div class="dialog-inner">
      <header class="dialog-head">
        <h3 id="dialog-${unit.id}-title">${name} ${unit.isSampleContent ? badge(ctx, 'sample') : ''}</h3>
        <button type="button" class="icon-btn" data-close-dialog aria-label="${t.units.close}">${icon('close', 22)}</button>
      </header>
      <div class="dialog-scroll">
        ${gallery(ctx, unit)}
        <div class="dialog-body">
          ${loc ? html`<p class="unit-place">${icon('pin', 16)}<span>${ctx.x(loc.name)} — ${ctx.x(loc.description)}</span>
            ${isHttpsUrl(loc.googleMapsLink) ? html`<a href="${loc.googleMapsLink }" target="_blank" rel="noopener noreferrer">${t.units.viewMap}</a>` : ''}</p>` : ''}
          <p>${ctx.x(unit.description)}</p>
          <dl class="detail-list">
            ${specs(ctx, unit).map((s) => html`<div class="${s.wide ? 'wide' : ''}"><dt>${s.label}</dt><dd>${s.value}</dd></div>`)}
            ${p.checkInTime ? html`<div><dt>${t.units.checkIn}</dt><dd>${p.checkInTime}</dd></div>` : ''}
            ${p.checkOutTime ? html`<div><dt>${t.units.checkOut}</dt><dd>${p.checkOutTime}</dd></div>` : ''}
          </dl>
          ${amenities.length ? html`<h4>${t.units.amenities}</h4>
            <ul class="included-list">${amenities.map((a) => html`<li><span class="included-icon">${icon(a.icon, 18)}</span><span><strong>${ctx.x(a.label)}</strong>${a.note ? html`<span>${ctx.x(a.note)}</span>` : ''}</span></li>`)}</ul>` : ''}
          <h4>${t.units.pricingTitle}</h4>
          ${monthlyEtb(unit)
            ? html`<div class="price-panel">
                <p class="price-panel-main"><strong>${formatMoney(monthlyEtb(unit) , 'ETB', ctx.lang)}</strong> <span>/ ${t.units.perMonth}</span></p>
                <ul class="price-panel-points">
                  <li>${icon('check', 16)} ${t.units.priceIncluded}</li>
                  <li>${icon('check', 16)} ${t.units.priceNoPayNow}</li>
                  <li>${icon('chat', 16)} ${t.units.shortStay}</li>
                </ul>
                <p class="small muted">${t.units.priceNote}</p>
              </div>`
            : rates.length
            ? html`<ul class="rate-list">${rates.map((r) => html`<li><span>${fmt(t.units.per, { period: periodLabel(ctx, r.period) })}</span><strong>${formatMoney(r.amount, r.currency)}</strong></li>`)}</ul>
                <p class="small muted">${t.units.priceNote}</p>`
            : html`<p>${t.units.pricing}. ${t.units.quote}</p>`}
        </div>
      </div>
      <footer class="dialog-foot">
        <button type="button" class="btn btn-ghost" data-close-dialog>${t.units.close}</button>
        <a href="#booking" class="btn btn-primary" data-request-unit="${unit.id}" data-close-dialog>${t.units.request}</a>
      </footer>
    </div>
  </dialog>`;
}

export function unitsSection(ctx             )           {
  const { t, b } = ctx;
  return html`<section id="units" class="section" aria-labelledby="units-title">
    <div class="container">
      <div class="section-head reveal">
        <h2 id="units-title" class="h2">${t.units.title}</h2>
        <p class="section-intro">${t.units.intro}</p>
      </div>
      <div class="unit-grid">${b.units.map((u, i) => unitCard(ctx, u, i))}</div>
    </div>
    ${b.units.map((u) => unitDialog(ctx, u))}
  </section>`;
}
