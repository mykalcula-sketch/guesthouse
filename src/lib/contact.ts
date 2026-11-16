// Phone, WhatsApp, email and map-link helpers.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_RE.test(value);
}

/** Strip spaces, dashes, dots and brackets: "+251 (91) 123-4567" → "+251911234567". */
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s\-().]/g, '');
}

/** International format: "+" followed by country code and number, 8–15 digits in total. */
export function isInternationalPhone(value: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(normalizePhone(value));
}

/** Digits only, as required by wa.me links. Returns null if the number is not valid. */
export function whatsappDigits(value: string | null): string | null {
  if (!value || !isInternationalPhone(value)) return null;
  return normalizePhone(value).slice(1);
}

export function whatsappLink(number: string | null, message?: string): string | null {
  const digits = whatsappDigits(number);
  if (!digits) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function telLink(value: string | null): string | null {
  if (!value || !isInternationalPhone(value)) return null;
  return `tel:${normalizePhone(value)}`;
}

export function isGoogleMapsEmbedUrl(value: string | null): value is string {
  return !!value && /^https:\/\/www\.google\.com\/maps\/embed\?/.test(value);
}

export function isHttpsUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
