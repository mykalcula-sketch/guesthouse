// Generated from src/auth/rateLimit.ts by npm run build:vercel — edit the file in src/, not this one.
// Simple in-memory rate limiter (per IP address) to slow down password guessing
// and form spam. Resets when the server restarts — good enough for one server.

export class RateLimiter {
                   hits = new Map                  ();
           limit        ;
           windowMs        ;

  constructor(limit        , windowMs        ) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  /** Records an attempt. Returns false if the limit has been exceeded. */
  attempt(key        , now = Date.now())          {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) this.hits.clear();
    return recent.length <= this.limit;
  }

  reset(key        )       {
    this.hits.delete(key);
  }
}
