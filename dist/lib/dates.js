// Generated from src/lib/dates.ts by npm run build:vercel — edit the file in src/, not this one.
// Date helpers. All booking dates are calendar dates "YYYY-MM-DD" (no time),
// interpreted in the guest house's own time zone.

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Returns the UTC timestamp of a valid calendar date, or null if invalid (e.g. 2026-02-30). */
export function parseDate(value         )                {
  if (typeof value !== 'string') return null;
  const m = DATE_RE.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ts = Date.UTC(y, mo - 1, d);
  const check = new Date(ts);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
  return ts;
}

export function isValidDate(value         )                  {
  return parseDate(value) !== null;
}

/** Number of nights between two dates (check-out minus check-in). */
export function nightsBetween(checkIn        , checkOut        )                {
  const a = parseDate(checkIn);
  const b = parseDate(checkOut);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY_MS);
}

/** Today's date "YYYY-MM-DD" in the given IANA time zone. */
export function todayIn(timeZone        , now       = new Date())         {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type        ) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(date        , days        )         {
  const ts = parseDate(date);
  if (ts === null) throw new Error(`Invalid date: ${date}`);
  return new Date(ts + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Hotel convention: a stay occupies the nights from check-in up to (not including)
 * check-out. Two stays overlap only if each starts before the other ends, so a
 * guest may check in on the same day another guest checks out.
 */
export function rangesOverlap(aIn        , aOut        , bIn        , bOut        )          {
  return aIn < bOut && bIn < aOut;
}

export function describeDuration(nights        )         {
  const n = `${nights} night${nights === 1 ? '' : 's'}`;
  if (nights >= 28) {
    const months = Math.floor(nights / 30);
    const approx = months >= 1 ? `about ${months} month${months === 1 ? '' : 's'}` : 'about 4 weeks';
    return `${n} (${approx})`;
  }
  if (nights >= 7) {
    const weeks = Math.floor(nights / 7);
    const rest = nights % 7;
    return `${n} (${weeks} week${weeks === 1 ? '' : 's'}${rest ? ` + ${rest} night${rest === 1 ? '' : 's'}` : ''})`;
  }
  return n;
}

export function formatDisplayDate(date        )         {
  const ts = parseDate(date);
  if (ts === null) return date;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
}
