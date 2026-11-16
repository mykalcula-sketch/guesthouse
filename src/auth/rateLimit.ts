// Simple in-memory rate limiter (per IP address) to slow down password guessing
// and form spam. Resets when the server restarts — good enough for one server.

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  readonly limit: number;
  readonly windowMs: number;

  constructor(limit: number, windowMs: number) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  /** Records an attempt. Returns false if the limit has been exceeded. */
  attempt(key: string, now = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) this.hits.clear();
    return recent.length <= this.limit;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}
