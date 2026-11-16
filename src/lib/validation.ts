// Server-side validation for booking requests and availability searches.
// The browser checks the same things for convenience, but the server is the
// authority — never trust data only because the browser accepted it.

import type { Lang, UnitConfig } from '../config/types.ts';
import { fmt, getDictionary, tr } from '../i18n/index.ts';
import { addDays, isValidDate, nightsBetween } from './dates.ts';
import { isInternationalPhone, isValidEmail, normalizePhone } from './contact.ts';

export const MAX_NIGHTS = 365;
export const MAX_ADVANCE_DAYS = 730;
export const MAX_GUESTS = 30;
export const CONTACT_METHODS = ['whatsapp', 'phone', 'email'] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];

export type FieldErrors = Record<string, string>;

export interface StayInput {
  checkIn: string;
  checkOut: string;
  guests: number;
  /** null = no preference */
  unitId: string | null;
}

export interface BookingRequestInput extends StayInput {
  fullName: string;
  email: string | null;
  phone: string;
  country: string | null;
  message: string | null;
  contactMethod: ContactMethod;
  /** Language the guest used on the website. */
  lang?: Lang;
}

export interface StayRules {
  units: UnitConfig[];
  today: string;
  minimumNights: number | null;
  /** Language for error messages (default English). */
  lang?: Lang;
  /** Team-entered bookings may start in the past (e.g. a guest already staying). */
  allowPast?: boolean;
}

function str(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function toInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

/** Validates dates, guests and unit. Mutates `errors`. */
function checkStay(raw: Record<string, unknown>, rules: StayRules, errors: FieldErrors): StayInput {
  const lang = rules.lang ?? 'en';
  const e = getDictionary(lang).errors;
  const checkIn = str(raw.checkIn, 10);
  const checkOut = str(raw.checkOut, 10);
  const unitRaw = str(raw.unitId, 40);
  const guests = toInt(raw.guests);

  let unitId: string | null = null;
  if (unitRaw && unitRaw !== 'any') {
    if (rules.units.some((u) => u.id === unitRaw)) unitId = unitRaw;
    else errors.unitId = e.chooseUnit;
  }

  if (!checkIn) errors.checkIn = e.checkInRequired;
  else if (!isValidDate(checkIn)) errors.checkIn = e.checkInInvalid;
  else if (checkIn < rules.today && !rules.allowPast) errors.checkIn = e.checkInPast;
  else if (checkIn > addDays(rules.today, MAX_ADVANCE_DAYS)) errors.checkIn = e.checkInTooFar;

  if (!checkOut) errors.checkOut = e.checkOutRequired;
  else if (!isValidDate(checkOut)) errors.checkOut = e.checkOutInvalid;
  else if (!errors.checkIn && checkOut <= checkIn) errors.checkOut = e.checkOutAfter;

  if (!errors.checkIn && !errors.checkOut) {
    const nights = nightsBetween(checkIn, checkOut) ?? 0;
    if (nights > MAX_NIGHTS) errors.checkOut = fmt(e.tooLong, { n: MAX_NIGHTS });
    else if (rules.minimumNights && nights < rules.minimumNights) errors.checkOut = fmt(e.minNights, { n: rules.minimumNights });
  }

  if (guests === null) errors.guests = e.guestsRequired;
  else if (guests < 1) errors.guests = e.guestsMin;
  else if (guests > MAX_GUESTS) errors.guests = e.guestsMax;
  else if (unitId) {
    const unit = rules.units.find((u) => u.id === unitId);
    if (unit?.maxGuests && guests > unit.maxGuests) errors.guests = fmt(e.unitMaxGuests, { unit: tr(unit.name, lang), n: unit.maxGuests });
  }

  return { checkIn, checkOut, guests: guests ?? 0, unitId };
}

export function validateStay(raw: Record<string, unknown>, rules: StayRules):
  | { ok: true; data: StayInput }
  | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const data = checkStay(raw, rules, errors);
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

export function validateBookingRequest(raw: Record<string, unknown>, rules: StayRules):
  | { ok: true; data: BookingRequestInput }
  | { ok: false; errors: FieldErrors } {
  const e = getDictionary(rules.lang ?? 'en').errors;
  const errors: FieldErrors = {};
  const stay = checkStay(raw, rules, errors);

  const fullName = str(raw.fullName, 120);
  const email = str(raw.email, 254).toLowerCase();
  const phone = str(raw.phone, 40);
  const country = str(raw.country, 80);
  const message = str(raw.message, 2000);
  const contactMethod = str(raw.contactMethod, 20) as ContactMethod;

  if (fullName.length < 2) errors.fullName = e.nameRequired;

  if (!phone) errors.phone = e.phoneRequired;
  else if (!isInternationalPhone(phone)) errors.phone = e.phoneCountryCode;

  if (email && !isValidEmail(email)) errors.email = e.emailInvalid;

  if (!CONTACT_METHODS.includes(contactMethod)) errors.contactMethod = e.contactMethod;
  else if (contactMethod === 'email' && !email) errors.email = e.emailRequired;

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      ...stay,
      fullName,
      email: email || null,
      phone: normalizePhone(phone),
      country: country || null,
      message: message || null,
      contactMethod,
      lang: rules.lang ?? 'en',
    },
  };
}
