// Generated from src/views/logo.ts by npm run build:vercel — edit the file in src/, not this one.
// The guest house logo: an arched window — like the doorways of our buildings — with
// the courtyard palm and a warm evening sun inside. Fixed colours, so it looks the
// same in light and dark mode, on receipts and as the phone / browser icon.

import { raw,               } from '../lib/html.js';

const C = {
  top: '#C0643C', // terracotta, light
  bottom: '#8E3A1C', // terracotta, deep
  sky: '#F7D9B6',
  sun: '#F6B66A',
  palm: '#7A3518',
  line: '#FFF8F0',
};

/** The drawing itself (48 × 48), without the outer <svg>. `id` keeps gradients unique on a page. */
function inner(id        , rounded = true)         {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.top}"/><stop offset="1" stop-color="${C.bottom}"/></linearGradient></defs>
  <rect width="48" height="48" rx="${rounded ? 12 : 0}" fill="url(#${id})"/>
  <path d="M13 39V24.5a11 11 0 0 1 22 0V39z" fill="${C.sky}"/>
  <circle cx="29" cy="22" r="3.6" fill="${C.sun}"/>
  <g fill="none" stroke="${C.palm}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 39c.4-6 1.6-11 4-15.5" stroke-width="2"/>
    <path d="M24 23.5c-3-2.6-7.4-2.9-10.2-1.2 2.9 0 5.5.9 7.2 2.6M24 23.5c3.2-.9 6.6.2 8.4 2.6-2.4-.8-4.8-1-6.9-.4M24 23.5c-.2-3.4 1.6-6.4 4.6-7.8-1.6 2-2.5 4.2-2.7 6.6M24 23.5c-1.8-2.9-5.2-4.3-8.1-3.8" stroke-width="1.9"/>
  </g>
  <path d="M13 39V24.5a11 11 0 0 1 22 0V39" fill="none" stroke="${C.line}" stroke-width="2.6"/>
  <path d="M9.5 39h29" stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"/>`;
}

let counter = 0;

/** Inline logo for the page header, admin, etc. */
export function logoMark(size = 44)           {
  const id = `lg${size}-${counter++}`;
  return raw(`<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${inner(id)}</svg>`);
}

/** Standalone icon file (favicon, phone icon, receipts). */
export function logoIconSvg(opts                        = {})         {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${inner('g', opts.rounded !== false)}</svg>`;
}
