// A small stand-in for Turso's online database, used only by the tests.
// It speaks the same HTTP protocol ("Hrana" v2 pipeline) as Turso, backed by a
// local SQLite file, so the website's Turso code can be tested without internet.
// Each auth token gets its own empty database; each stream its own connection.

import { mkdtempSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type HValue = { type: 'null' } | { type: 'integer'; value: string } | { type: 'float'; value: number } | { type: 'text'; value: string } | { type: 'blob'; base64: string };

const dir = mkdtempSync(path.join(os.tmpdir(), 'hrana-'));
const streams = new Map<string, DatabaseSync>();
let nextBaton = 1;

function open(token: string): DatabaseSync {
  const file = path.join(dir, `${token.replace(/[^\w-]/g, '_')}.db`);
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 0;');
  return db;
}

function decodeArg(v: HValue): unknown {
  switch (v.type) {
    case 'null': return null;
    case 'integer': return Number(v.value);
    case 'float': return v.value;
    case 'text': return v.value;
    case 'blob': return Buffer.from(v.base64, 'base64');
  }
}

function encodeVal(v: unknown): HValue {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
  if (typeof v === 'bigint') return { type: 'integer', value: v.toString() };
  if (typeof v === 'string') return { type: 'text', value: v };
  if (v instanceof Uint8Array) return { type: 'blob', base64: Buffer.from(v).toString('base64') };
  return { type: 'text', value: String(v) };
}

function execute(db: DatabaseSync, stmt: { sql: string; args?: HValue[] }) {
  const rows = db.prepare(stmt.sql).all(...((stmt.args ?? []).map(decodeArg) as never[])) as Record<string, unknown>[];
  const meta = db.prepare('SELECT changes() AS c, last_insert_rowid() AS id').get() as { c: number; id: number };
  const cols = rows.length ? Object.keys(rows[0]).map((name) => ({ name })) : [];
  return {
    cols,
    rows: rows.map((r) => Object.values(r).map(encodeVal)),
    affected_row_count: /^\s*(insert|update|delete|replace)\b/i.test(stmt.sql) ? meta.c : 0,
    last_insert_rowid: String(meta.id),
  };
}

export interface HranaMock { url: string; requests: number; close(): Promise<void> }

export async function startHranaMock(): Promise<HranaMock> {
  const state = { requests: 0 };
  const server: Server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      state.requests++;
      const token = String(req.headers.authorization ?? '').replace(/^Bearer /, '');
      if (req.method !== 'POST' || req.url !== '/v2/pipeline' || !token) { res.writeHead(token ? 404 : 401); res.end(); return; }
      const { baton, requests } = JSON.parse(body) as { baton: string | null; requests: { type: string; stmt?: { sql: string; args?: HValue[] }; sql?: string }[] };
      let db = baton ? streams.get(baton) : open(token);
      if (!db) { res.writeHead(400); res.end('unknown baton'); return; }
      if (baton) streams.delete(baton);
      const results: unknown[] = [];
      let closed = false;
      for (const r of requests) {
        try {
          if (r.type === 'execute') results.push({ type: 'ok', response: { type: 'execute', result: execute(db, r.stmt!) } });
          else if (r.type === 'sequence') { db.exec(r.sql!); results.push({ type: 'ok', response: { type: 'sequence' } }); }
          else if (r.type === 'close') { results.push({ type: 'ok', response: { type: 'close' } }); closed = true; }
          else results.push({ type: 'error', error: { message: `unsupported request ${r.type}` } });
        } catch (err) {
          results.push({ type: 'error', error: { message: err instanceof Error ? err.message : String(err), code: 'SQLITE_ERROR' } });
        }
      }
      let newBaton: string | null = null;
      if (closed) {
        // Like Turso: closing a stream with an open transaction rolls it back.
        try { db.exec('ROLLBACK'); } catch { /* no transaction was open */ }
        db.close();
      } else {
        newBaton = `b${nextBaton++}`;
        streams.set(newBaton, db);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ baton: newBaton, base_url: null, results }));
      db = undefined;
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  server.unref(); // never keeps the test process alive
  const a = server.address();
  return {
    url: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : 0}`,
    get requests() { return state.requests; },
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
