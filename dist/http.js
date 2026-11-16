// Generated from src/http.ts by npm run build:vercel — edit the file in src/, not this one.
// Small HTTP helpers: responses, body parsing, security headers, static files.

import { createReadStream, statSync } from 'node:fs';
                                                                 
import path from 'node:path';

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "style-src-attr 'unsafe-inline'",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  'frame-src https://www.google.com',
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

export function securityHeaders(res                , isProduction         )       {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

export function sendHtml(res                , status        , body        , extraHeaders                         = {})       {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(body);
}

export function sendJson(res                , status        , data         )       {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

export function redirect(res                , location        , headers                                    = {})       {
  res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers });
  res.end();
}

export class BodyError extends Error {
           status        ;
  constructor(status        , message        ) {
    super(message);
    this.status = status;
  }
}

export async function readBody(req                 , limit = 32 * 1024)                  {
  const chunks           = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk          ).length;
    if (size > limit) throw new BodyError(413, 'Request is too large.');
    chunks.push(chunk          );
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Reads a binary body (used for photo uploads). */
export async function readRaw(req                 , limit        )                  {
  const declared = Number(req.headers['content-length'] ?? 0);
  if (declared > limit) throw new BodyError(413, 'The file is too large.');
  const chunks           = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk          ).length;
    if (size > limit) throw new BodyError(413, 'The file is too large.');
    chunks.push(chunk          );
  }
  return Buffer.concat(chunks);
}

export async function readJson(req                 )                                   {
  if (!(req.headers['content-type'] ?? '').includes('application/json')) throw new BodyError(415, 'Expected JSON.');
  try {
    const parsed          = JSON.parse(await readBody(req));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed                           ;
  } catch (err) {
    if (err instanceof BodyError) throw err;
    throw new BodyError(400, 'Invalid JSON.');
  }
}

export async function readForm(req                 )                                  {
  const out                         = {};
  for (const [k, v] of new URLSearchParams(await readBody(req))) out[k] = v;
  return out;
}

/** Rejects cross-site form posts: the Origin (if sent) must match this site. */
export function sameOrigin(req                 )          {
  const origin = req.headers.origin;
  if (!origin) return true; // older browsers / same-origin navigations; cookies are SameSite=Strict anyway
  try {
    const host = new URL(origin).host;
    if (host === req.headers.host) return true;
    // Behind a hosting platform's proxy the original address arrives in X-Forwarded-Host.
    return process.env.TRUST_PROXY === 'true' && host === String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim();
  } catch {
    return false;
  }
}

const TYPES                         = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
};

/** Serves a file from /public. Returns false if it does not exist. */
export function serveStatic(req                 , res                , publicDir        , urlPath        , isProduction         )          {
  let decoded        ;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return false;
  }
  const file = path.resolve(publicDir, `.${path.posix.normalize(decoded)}`);
  if (!file.startsWith(publicDir + path.sep)) return false;
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return false;
  let stat;
  try {
    stat = statSync(file);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;
  const immutable = isProduction && /\.(css|js)$/.test(file) ? 'public, max-age=86400' : isProduction ? 'public, max-age=3600' : 'no-cache';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Cache-Control': immutable });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
  return true;
}
