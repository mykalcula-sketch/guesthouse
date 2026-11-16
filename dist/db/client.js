// Generated from src/db/client.ts by npm run build:vercel — edit the file in src/, not this one.
// One small database interface, two places the data can live:
//
//   • LOCAL — a SQLite file on the server (built into Node.js). Used on your own
//             computer, in the tests, and on hosts with a permanent disk (Render).
//   • TURSO — an online SQLite database (turso.tech, free plan) reached over HTTPS.
//             Used on Vercel, because Vercel keeps no files between visits.
//
// Both speak the same SQL, so the booking rules — including the database-level
// "no double booking" triggers — are identical in both places. No packages are
// needed: Turso is called with fetch() using its HTTP protocol ("Hrana").

import { mkdirSync } from 'node:fs';
import path from 'node:path';

                                                           
                                                                     
                                          

/** What a transaction (and the database itself) can do. */
                       
                                                             
                                                                  
                                                          
 

                                  
                                   
     
                                                                                  
                                                                               
     
                                                           
                                                                               
                                     
                
 

/** Thrown for SQL errors from either place; `message` contains the database's own message. */
export class DbError extends Error {
           code                    ;
  constructor(message        , code         ) {
    super(message);
    this.code = code;
  }
}

/** A queue: one write transaction at a time inside this server process. */
function mutex() {
  let tail                   = Promise.resolve();
  return function lock   (fn                  )             {
    const run = tail.then(fn, fn);
    tail = run.catch(() => undefined);
    return run;
  };
}

// ------------------------------------------------------------------ local file (node:sqlite)

export async function openLocal(file        )              {
  const { DatabaseSync } = await import('node:sqlite');
  if (file !== ':memory:') mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const lock = mutex();
  const wrapErr = (err         )        => {
    if (err instanceof Error) throw new DbError(err.message, (err                     ).code);
    throw err;
  };
  const args = (a             = []) => a           ;
  const exec       = {
    async all   (sql        , a             ) {
      try { return db.prepare(sql).all(...args(a))       ; } catch (err) { return wrapErr(err); }
    },
    async get   (sql        , a             ) {
      try { return (db.prepare(sql).get(...args(a))                 ) ?? null; } catch (err) { return wrapErr(err); }
    },
    async run(sql        , a             ) {
      try {
        const r = db.prepare(sql).run(...args(a));
        return { changes: Number(r.changes), lastId: r.lastInsertRowid == null ? null : Number(r.lastInsertRowid) };
      } catch (err) {
        return wrapErr(err);
      }
    },
  };
  return {
    kind: 'local',
    all: exec.all,
    get: exec.get,
    // Single writes also wait for any open transaction, so they never end up inside it.
    run: (sql, a) => lock(() => exec.run(sql, a)),
    transaction   (fn                          ) {
      return lock(async () => {
        db.exec('BEGIN IMMEDIATE');
        try {
          const out = await fn(exec);
          db.exec('COMMIT');
          return out;
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      });
    },
    script(sql        ) {
      return lock(async () => {
        db.exec('BEGIN IMMEDIATE');
        try {
          db.exec(sql);
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          wrapErr(err);
        }
      });
    },
    close() { db.close(); },
  };
}

// ------------------------------------------------------------------ Turso (HTTPS, "Hrana" protocol)

             
                    
                                      
                                    
                                   
                                     

                                                                                                                                         
                                                   
                                                                                                         
                                                                                                 

function encode(v                                )         {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new DbError('Numbers must be finite.');
    return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
  }
  if (typeof v === 'string') return { type: 'text', value: v };
  return { type: 'blob', base64: Buffer.from(v).toString('base64') };
}

function decode(v        )          {
  switch (v.type) {
    case 'null': return null;
    case 'integer': return Number(v.value);
    case 'float': return v.value;
    case 'text': return v.value;
    case 'blob': return Buffer.from(v.base64 ?? '', 'base64');
    default: return null;
  }
}

function toRows   (r             )      {
  const names = r.cols.map((c, i) => c.name ?? `col${i}`);
  return r.rows.map((row) => Object.fromEntries(row.map((v, i) => [names[i], decode(v)]))     );
}

function toRun(r             )            {
  return { changes: r.affected_row_count, lastId: r.last_insert_rowid == null ? null : Number(r.last_insert_rowid) };
}

function stmt(sql        , args             = []) {
  return { sql, args: args.map(encode), want_rows: true };
}

/**
 * url:   the database address from Turso, e.g. libsql://guesthouse-yourname.turso.io
 * token: a database token from Turso (secret — it goes in Vercel's settings, never in the code)
 */
export function openTurso(url        , token        , fetchImpl               = fetch)     {
  const origin = url.trim().replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '');
  if (!/^https?:\/\//.test(origin)) throw new Error('TURSO_DATABASE_URL must start with libsql:// or https://');

  /** One HTTPS request. `baton` continues an open stream (used by transactions). */
  async function pipeline(base        , baton               , requests           , retry         )                             {
    let lastErr          = null;
    for (let attempt = 0; attempt < (retry ? 3 : 1); attempt++) {
      let res          ;
      try {
        res = await fetchImpl(`${base}/v2/pipeline`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ baton, requests }),
        });
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      if (res.status === 401 || res.status === 403) throw new DbError('The online database refused the token (check TURSO_AUTH_TOKEN).');
      if (res.status >= 500 && retry && attempt < 2) { lastErr = new Error(`HTTP ${res.status}`); await new Promise((r) => setTimeout(r, 250 * (attempt + 1))); continue; }
      if (!res.ok) throw new DbError(`Online database error (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`);
      return (await res.json())                     ;
    }
    throw new DbError(`Could not reach the online database: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`);
  }

  function check(r                     )              {
    if (!r) throw new DbError('Empty answer from the online database.');
    if (r.type === 'error') throw new DbError(r.error?.message ?? 'Database error', r.error?.code);
    return r.response .result               ;
  }

  /** A single statement on its own (safe to retry: it either ran or it did not). */
  async function once(sql        , args             , retryable = true)                       {
    const out = await pipeline(origin, null, [{ type: 'execute', stmt: stmt(sql, args) }, { type: 'close' }], retryable);
    return check(out.results[0]);
  }

  const isRead = (sql        ) => /^\s*(select|with|pragma)\b/i.test(sql);

  return {
    kind: 'turso',
    async all   (sql        , args             ) { return toRows   (await once(sql, args)); },
    async get   (sql        , args             ) { return toRows   (await once(sql, args))[0] ?? null; },
    async run(sql        , args             ) { return toRun(await once(sql, args, isRead(sql))); },

    async transaction   (fn                          )             {
      // An interactive transaction: the "baton" keeps the same database stream open
      // between our requests, so reads and writes inside see one consistent state.
      let base = origin;
      let baton                = null;
      const step = async (requests           )                     => {
        const out = await pipeline(base, baton, requests, false);
        baton = out.baton;
        if (out.base_url) base = out.base_url.replace(/\/+$/, '');
        return out.results;
      };
      const exec = async (sql        , args             ) => check((await step([{ type: 'execute', stmt: stmt(sql, args) }]))[0]);
      const tx       = {
        async all   (sql        , args             ) { return toRows   (await exec(sql, args)); },
        async get   (sql        , args             ) { return toRows   (await exec(sql, args))[0] ?? null; },
        async run(sql        , args             ) { return toRun(await exec(sql, args)); },
      };
      // Only one writer at a time: if another transaction holds the lock, wait a moment and try again.
      for (let attempt = 0; ; attempt++) {
        try {
          await exec('BEGIN IMMEDIATE');
          break;
        } catch (err) {
          const busy = err instanceof Error && /locked|busy/i.test(err.message);
          try { await step([{ type: 'close' }]); } catch { /* stream already gone */ }
          base = origin;
          baton = null;
          if (!busy || attempt >= 20) throw err;
          await new Promise((r) => setTimeout(r, 60 + Math.random() * 120 * (attempt + 1)));
        }
      }
      try {
        const result = await fn(tx);
        check((await step([{ type: 'execute', stmt: stmt('COMMIT') }, { type: 'close' }]))[0]);
        return result;
      } catch (err) {
        try { await step([{ type: 'execute', stmt: stmt('ROLLBACK') }, { type: 'close' }]); } catch { /* the stream closes by itself */ }
        throw err;
      }
    },

    async script(sql        ) {
      const out = await pipeline(origin, null, [{ type: 'sequence', sql: `BEGIN IMMEDIATE;\n${sql}\nCOMMIT;` }, { type: 'close' }], false);
      const r = out.results[0];
      if (!r || r.type === 'error') {
        try { await once('ROLLBACK', [], false); } catch { /* nothing to undo */ }
        throw new DbError(r?.error?.message ?? 'Database error', r?.error?.code);
      }
    },
    close() { /* nothing to close: every call is its own HTTPS request */ },
  };
}
