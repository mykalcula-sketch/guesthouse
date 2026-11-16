// Generated from src/lib/env.ts by npm run build:vercel — edit the file in src/, not this one.
// Runtime settings read from environment variables (.env file).

import { existsSync } from 'node:fs';
import path from 'node:path';

const envFile = path.resolve(process.cwd(), '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const isProduction = process.env.NODE_ENV === 'production';

function bool(value                    , fallback         )          {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes'].includes(value.toLowerCase());
}

export const settings = {
  isProduction,
  port: Number(process.env.PORT) || 3000,
  /** Port of the separate admin website (when the two websites run on two ports). */
  adminPort: Number(process.env.ADMIN_PORT) || 3001,
  /**
   * One-port hosting (Render, Railway, Fly …): the admin website answers only on this
   * address, e.g. "admin.yourguesthouse.com"; every other address gets the public website.
   */
  adminHost: (process.env.ADMIN_HOST || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''),
  /** Use the X-Forwarded-For / X-Forwarded-Proto headers from the hosting platform's proxy. */
  trustProxy: bool(process.env.TRUST_PROXY, false),
  /** Address of the public website, for the admin's "View website" link. */
  publicSiteUrl: process.env.PUBLIC_SITE_URL || '',
  databasePath: process.env.DATABASE_PATH || './data/bookings.db',
  /** Online database (Turso) — used on Vercel. When set, DATABASE_PATH is not used. */
  tursoUrl: (process.env.TURSO_DATABASE_URL || '').trim(),
  tursoToken: (process.env.TURSO_AUTH_TOKEN || '').trim(),
  showPlaceholders: bool(process.env.SHOW_PLACEHOLDERS, false),
  admin: {
    username: process.env.ADMIN_USERNAME?.trim() || '',
    passwordHash: process.env.ADMIN_PASSWORD_HASH?.trim() || '',
    sessionSecret: process.env.SESSION_SECRET || '',
    /**
     * One-time code for creating the first owner account in the browser
     * (Admin → /admin/setup). Only works while no owner account exists.
     */
    setupCode: (process.env.SETUP_CODE || '').trim(),
  },
};

/**
 * Problems that keep the admin login switched off. There is never a default password:
 * the first owner comes either from ADMIN_USERNAME + ADMIN_PASSWORD_HASH, or is created
 * once in the browser with the SETUP_CODE (see README → "Put it online").
 */
export function adminConfigProblems()           {
  const problems           = [];
  const a = settings.admin;
  if (a.sessionSecret.length < 32) problems.push('SESSION_SECRET must be at least 32 characters long.');
  if (a.username && !a.passwordHash.startsWith('scrypt$')) problems.push('ADMIN_PASSWORD_HASH is missing or invalid — create it with `npm run hash-password`.');
  if (!a.username && a.passwordHash) problems.push('ADMIN_USERNAME is not set (ADMIN_PASSWORD_HASH is).');
  if (a.setupCode && a.setupCode.length < 12) problems.push('SETUP_CODE must be at least 12 characters long.');
  return problems;
}

/** True when the first owner can be created in the browser. */
export function setupCodeEnabled()          {
  return settings.admin.setupCode.length >= 12;
}
