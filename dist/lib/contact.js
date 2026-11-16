// Generated from src/lib/contact.ts by npm run build:vercel — edit the file in src/, not this one.
// Phone, WhatsApp, email and map-link helpers.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value        )          {
  return value.length <= 254 && EMAIL_RE.test(value);
}

/** Strip spaces, dashes, dots and brackets: "+251 (91) 123-4567" → "+251911234567". */
export function normalizePhone(value        )         {
  return value.trim().replace(/[\s\-().]/g, '');
}

/** International format: "+" followed by country code and number, 8–15 digits in total. */
export function isInternationalPhone(value        )          {
  return /^\+[1-9]\d{7,14}$/.test(normalizePhone(value));
}

/** Digits only, as required by wa.me links. Returns null if the number is not valid. */
export function whatsappDigits(value               )                {
  if (!value || !isInternationalPhone(value)) return null;
  return normalizePhone(value).slice(1);
}

export function whatsappLink(number               , message         )                {
  const digits = whatsappDigits(number);
  if (!digits) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function telLink(value               )                {
  if (!value || !isInternationalPhone(value)) return null;
  return `tel:${normalizePhone(value)}`;
}

export function isGoogleMapsEmbedUrl(value               )                  {
  return !!value && /^https:\/\/www\.google\.com\/maps\/embed\?/.test(value);
}

export function isHttpsUrl(value               )                  {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
