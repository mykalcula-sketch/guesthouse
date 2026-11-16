// Generated from src/lib/setup.ts by npm run build:vercel — edit the file in src/, not this one.
// Lists the business details that are still missing from business.ts.

                                                         
import { tr } from '../i18n/index.js';
import { isHttpsUrl, isInternationalPhone, isValidEmail } from './contact.js';
import { listPhotos } from './photos.js';
import { configuredRates } from './pricing.js';

                                
                
                
                
 

export function setupChecklist(b                )                  {
  const items                  = [
    { label: 'Guest house name', done: !!b.name },
    { label: 'Website address (siteUrl)', done: isHttpsUrl(b.siteUrl), hint: 'Needed for search engines and social sharing.' },
    { label: 'WhatsApp number (international format)', done: !!b.contact.whatsapp && isInternationalPhone(b.contact.whatsapp) },
    { label: 'Phone number (international format)', done: !!b.contact.phone && isInternationalPhone(b.contact.phone) },
    { label: 'Business email', done: !!b.contact.email && isValidEmail(b.contact.email) },
    ...b.locations.map((l) => ({ label: `${tr(l.name, 'en')}: Google Maps link`, done: isHttpsUrl(l.googleMapsLink) })),
    { label: 'Check-in and check-out times', done: !!b.policies.checkInTime && !!b.policies.checkOutTime },
    { label: 'Cancellation and refund policy', done: !!b.policies.cancellation },
    { label: 'Deposit requirements', done: !!b.policies.deposit },
    { label: 'Payment methods', done: b.policies.paymentMethods.length > 0 },
    { label: 'How payments are arranged (e.g. monthly)', done: !!b.policies.paymentArrangement },
    { label: 'House rules', done: b.policies.houseRules.length > 0 },
    { label: 'Homepage photo (Admin → Photos)', done: listPhotos('hero').length > 0 || (!!b.hero.image && !b.hero.image.isSample) },
  ];
  for (const u of b.units) {
    const name = tr(u.name, 'en');
    items.push(
      { label: `${name}: beds and maximum guests`, done: !!u.beds && u.maxGuests !== null },
      { label: `${name}: photos (Admin → Photos)`, done: listPhotos(u.id).length > 0 || u.photos.some((p) => !p.isSample) },
      { label: `${name}: prices (optional)`, done: configuredRates(u).length > 0, hint: 'Optional — without prices the site shows "Contact us for pricing".' },
    );
  }
  return items;
}
