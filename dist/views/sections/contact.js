// Generated from src/views/sections/contact.ts by npm run build:vercel — edit the file in src/, not this one.
import { fmt } from '../../i18n/index.js';
import { isHttpsUrl, isValidEmail, telLink, whatsappDigits, whatsappLink } from '../../lib/contact.js';
import { html,               } from '../../lib/html.js';
import { icon } from '../icons.js';
import { badge, homeLink,                  } from '../site.js';
import { brand } from './header.js';

/** Small contact strip: buttons to reach the host, plus the two locations. */
export function contactSection(ctx             )           {
  const { t, b } = ctx;
  const c = b.contact;
  const wa = whatsappDigits(c.whatsapp);
  const phones = [c.phone, c.phone2].filter((p)              => !!p && !!telLink(p));
  const emailOk = !!c.email && isValidEmail(c.email);
  const social = c.social.filter((s) => isHttpsUrl(s.url));
  const buttons             = [];
  if (wa) buttons.push(html`<a class="btn btn-primary btn-sm" href="${whatsappLink(c.whatsapp) }" data-whatsapp="${wa}" target="_blank" rel="noopener noreferrer">${icon('whatsapp', 18)} ${t.contact.whatsapp}</a>`);
  if (emailOk) buttons.push(html`<a class="btn btn-ghost btn-sm" href="mailto:${c.email }">${icon('mail', 18)} ${c.email}</a>`);
  const missing = !wa || !phones.length || !emailOk;
  return html`<section id="contact" class="section section-tint contact-simple" aria-labelledby="contact-title">
    <div class="container">
      <h2 id="contact-title" class="h3">${t.contact.title}</h2>
      ${phones.length ? html`<ul class="phone-list">
        ${phones.map((p) => html`<li>
          <a class="phone-number" href="${telLink(p) }">${icon('phone', 18)}<span dir="ltr">${p}</span></a>
          <a class="btn btn-primary btn-sm" href="${telLink(p) }">${t.contact.call}</a>
        </li>`)}
      </ul>` : ''}
      ${buttons.length ? html`<div class="contact-buttons">${buttons}</div>` : ''}
      <p class="map-links">${b.locations.filter((l) => isHttpsUrl(l.googleMapsLink)).map((l) => html`<a class="map-link" href="${l.googleMapsLink }" target="_blank" rel="noopener noreferrer">${icon('pin', 16)} ${ctx.x(l.name)}</a>`)}</p>
    </div>
  </section>`;
}

/** A round WhatsApp button in the corner (only when a number is set). */
export function floatingWhatsapp(ctx             )           {
  const wa = whatsappDigits(ctx.b.contact.whatsapp);
  if (!wa) return html``;
  return html`<a class="wa-float" href="https://wa.me/${wa}" data-whatsapp="${wa}" target="_blank" rel="noopener noreferrer" aria-label="${ctx.t.contact.whatsappCta}">${icon('whatsapp', 28)}</a>`;
}

export function faqItems(ctx             )                             {
  const { t, b, x } = ctx;
  const f = t.faq;
  const p = b.policies;
  const c = b.contact;
  const ways = [
    whatsappDigits(c.whatsapp) ? fmt(f.contactHost.viaWhatsapp, { value: c.whatsapp  }) : null,
    telLink(c.phone) ? fmt(f.contactHost.viaPhone, { value: [c.phone, c.phone2].filter(Boolean).join(ctx.lang === 'am' ? ' ወይም ' : ' or ') }) : null,
    c.email && isValidEmail(c.email) ? fmt(f.contactHost.viaEmail, { value: c.email }) : null,
  ].filter((w)              => !!w);
  const sep = ctx.lang === 'am' ? '፣ ' : ', ';
  const wifiAmenity = b.amenities.find((a) => a.id === 'wifi');
  const items = [
    f.howRequest,
    f.confirmed,
    f.where,
    { q: f.longStay.q, a: `${f.longStay.a} ${p.paymentArrangement ? x(p.paymentArrangement) : f.longStay.paymentDefault}` },
    {
      q: f.payments.q,
      a: [f.payments.a, p.paymentMethods.length ? fmt(f.payments.methods, { list: p.paymentMethods.map(x).join(sep) }) : f.payments.methodsTbc, p.deposit ? x(p.deposit) : '']
        .filter(Boolean).join(' '),
    },
    ...(wifiAmenity?.status === 'coming-soon' ? [f.wifi] : []),
    f.laundry,
    { q: f.cancellation.q, a: p.cancellation ? x(p.cancellation) : f.cancellation.tbc },
    { q: f.times.q, a: p.checkInTime && p.checkOutTime ? fmt(f.times.a, { in: p.checkInTime, out: p.checkOutTime }) : f.times.tbc },
    { q: f.contactHost.q, a: ways.length ? fmt(f.contactHost.a, { list: ways.join(sep) }) : f.contactHost.fallback },
  ];
  return items;
}

export function faqSection(ctx             )           {
  const { t } = ctx;
  return html`<section id="faq" class="section" aria-labelledby="faq-title">
    <div class="container faq-grid">
      <div class="section-head reveal">
        <h2 id="faq-title" class="h2">${t.faq.title}</h2>
      </div>
      <div class="faq-list">
        ${t.faq.simple.map((f) => html`<details class="faq reveal"><summary><span>${f.q}</span>${icon('plus', 20, 'faq-icon')}</summary><div class="faq-answer"><p>${f.a}</p></div></details>`)}
      </div>
    </div>
  </section>`;
}

export function footer(ctx             )           {
  const { t, b } = ctx;
  return html`<footer class="site-footer">
    <div class="container footer-base">
      <nav aria-label="Footer"><ul class="footer-links">
        <li><a href="${homeLink(ctx, '#units')}">${t.nav.units}</a></li>
        <li><a href="${homeLink(ctx, '#booking')}">${t.nav.book}</a></li>
        <li><a href="${homeLink(ctx, '#contact')}">${t.nav.contact}</a></li>
      </ul></nav>
      <p class="footer-copy">© ${ctx.year} · ${b.locations.map((l) => ctx.x(l.name)).join(' · ')}, ${ctx.x(b.city)}</p>
    </div>
  </footer>`;
}
