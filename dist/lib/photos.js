// Generated from src/lib/photos.ts by npm run build:vercel — edit the file in src/, not this one.
// Photos uploaded in Admin → Photos.
//
// The homepage has one photo space; each room has five (main photo, bedroom,
// living room, kitchen, bathroom). Uploading a new photo for the same space
// replaces the old one. Photos are kept IN THE DATABASE, so they survive on hosts
// without a permanent disk (like Vercel). They are served at
// /images/uploads/<file> with long browser/CDN caching (the file name changes
// whenever a photo is replaced).
//
// Photos that are part of the website itself (business.ts → photos) are normal
// files in public/images and are not handled here.

import { randomBytes } from 'node:crypto';
import { business } from '../config/business.js';
                                          

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const UPLOAD_PATH = '/images/uploads/';

export const PHOTO_KINDS = ['main', 'bedroom', 'living', 'kitchen', 'bathroom']         ;
                                                     
export const PHOTO_KIND_LABELS                            = {
  main: 'Main photo',
  bedroom: 'Bedroom',
  living: 'Living room',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
};

const FILE_RE = /^[a-z0-9-]+-(main|bedroom|living|kitchen|bathroom)-[a-z0-9]+\.(jpg|png|webp)$/;
const TYPES                         = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

                                                                           

function unitLabel(id        )         {
  const u = business.units.find((x) => x.id === id);
  if (!u) return id;
  return typeof u.name === 'string' ? u.name : u.name.en;
}

/** Every place photos can be uploaded, with the photo spaces each one has. */
export function photoPlaces()                                                               {
  return [
    { id: 'hero', label: 'Homepage — large photo at the top', kinds: ['main'] },
    ...business.units.map((u) => ({ id: u.id, label: unitLabel(u.id), kinds: PHOTO_KINDS })),
  ];
}

// ---------------------------------------------------------------- the list of uploaded photos
// Kept in memory so pages can be drawn without waiting; refreshed from the database
// at the start of each request (at most every few seconds per server).

let database            = null;
let index                                                     = [];
let loadedAt = 0;
const FRESH_MS = 5000;

export function usePhotoDatabase(db    )       {
  database = db;
  loadedAt = 0;
}

export async function refreshPhotos(force = false)                {
  if (!database) return;
  if (!force && Date.now() - loadedAt < FRESH_MS) return;
  index = await database.all                                                  ('SELECT place, kind, file FROM photos ORDER BY id');
  loadedAt = Date.now();
}

/** The photos of a place, in the fixed order main → bedroom → living room → kitchen → bathroom. */
export function listPhotos(place        )                {
  const out                = [];
  for (const kind of PHOTO_KINDS) {
    const row = index.filter((p) => p.place === place && p.kind === kind).pop(); // newest wins
    if (row) out.push({ kind, file: row.file, src: UPLOAD_PATH + row.file });
  }
  return out;
}

/** Detects the real image type from the file's first bytes (not its name). */
export function detectImageType(buf        )                                {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export class PhotoError extends Error {}

export function isPhotoKind(value         )                     {
  return typeof value === 'string' && (PHOTO_KINDS                     ).includes(value);
}

function needDb()     {
  if (!database) throw new PhotoError('Photo storage is not ready.');
  return database;
}

/** Saves a photo into one photo space, replacing the previous photo there. */
export async function savePhoto(place        , kind           , data        )                       {
  const allowed = photoPlaces().find((p) => p.id === place)?.kinds ?? [];
  if (!allowed.includes(kind)) throw new PhotoError('Unknown photo space.');
  if (data.length > MAX_PHOTO_BYTES) throw new PhotoError('The photo is too large (maximum 10 MB).');
  const type = detectImageType(data);
  if (!type) throw new PhotoError('Only JPG, PNG or WebP photos can be uploaded.');
  const file = `${place}-${kind}-${Date.now().toString(36)}${randomBytes(3).toString('hex')}.${type}`;
  await needDb().transaction(async (tx) => {
    await tx.run('INSERT INTO photos (place, kind, file, content_type, data) VALUES (?, ?, ?, ?, ?)', [place, kind, file, TYPES[type], data]);
    await tx.run('DELETE FROM photos WHERE place = ? AND kind = ? AND file <> ?', [place, kind, file]);
  });
  await refreshPhotos(true);
  return { kind, file, src: UPLOAD_PATH + file };
}

export async function deletePhoto(place        , kind           )                {
  if (!isPhotoKind(kind)) throw new PhotoError('Photo not found.');
  const res = await needDb().run('DELETE FROM photos WHERE place = ? AND kind = ?', [place, kind]);
  if (!res.changes) throw new PhotoError('Photo not found.');
  await refreshPhotos(true);
}

/** The bytes of one uploaded photo, for /images/uploads/<file>. */
export async function readPhoto(file        )                                                        {
  if (!FILE_RE.test(file) || !database) return null;
  const row = await database.get                                            ('SELECT data, content_type FROM photos WHERE file = ?', [file]);
  return row ? { data: Buffer.from(row.data), contentType: row.content_type } : null;
}
