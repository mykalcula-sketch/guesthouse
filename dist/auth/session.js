// Generated from src/auth/session.ts by npm run build:vercel — edit the file in src/, not this one.
// Signed, expiring admin session cookie (HMAC-SHA256). The cookie is HttpOnly
// (invisible to JavaScript) and SameSite=Strict (not sent by other websites).

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'gh_admin';
export const SESSION_HOURS = 12;

function sign(payload        , secret        )         {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(username        , secret        , now = Date.now())         {
  const expires = now + SESSION_HOURS * 60 * 60 * 1000;
  const payload = `${Buffer.from(username).toString('base64url')}.${expires}.${randomBytes(8).toString('base64url')}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the username if the token is genuine and not expired, otherwise null. */
export function verifySessionToken(token                    , secret        , now = Date.now())                {
  if (!token || secret.length < 32) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const payload = parts.slice(0, 3).join('.');
  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(parts[3]);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  if (!(Number(parts[1]) > now)) return null;
  return Buffer.from(parts[0], 'base64url').toString();
}

export function sessionCookie(token        , secure         )         {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookie(secure         )         {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;
}

export function parseCookies(header                    )                         {
  const out                         = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}
