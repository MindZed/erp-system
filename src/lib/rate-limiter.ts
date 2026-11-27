// src/lib/rate-limiter.ts

const WINDOW_SIZE_MS = 60 * 1000; // 1 minute window
const MAX_TRACKED_KEYS = 5000;

const globalForRateLimit = globalThis as unknown as {
  __mzRateHitCounts?: Map<string, number[]>;
  __mzRateLastSweep?: number;
};

const hitCounts = globalForRateLimit.__mzRateHitCounts || new Map<string, number[]>();
if (!globalForRateLimit.__mzRateHitCounts) {
  globalForRateLimit.__mzRateHitCounts = hitCounts;
}

export function checkRateLimit(apiKey: string, limitRpm: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const windowStart = now - WINDOW_SIZE_MS;

  // Periodic lazy sweep to prevent unbounded memory growth
  if (
    hitCounts.size > MAX_TRACKED_KEYS ||
    !globalForRateLimit.__mzRateLastSweep ||
    now - globalForRateLimit.__mzRateLastSweep > 5 * 60 * 1000
  ) {
    cleanupRateLimiter();
    globalForRateLimit.__mzRateLastSweep = now;
  }

  let hits = hitCounts.get(apiKey) || [];
  hits = hits.filter((timestamp) => timestamp > windowStart);

  if (hits.length >= limitRpm) {
    hitCounts.set(apiKey, hits);
    return { allowed: false, remaining: 0 };
  }

  hits.push(now);
  hitCounts.set(apiKey, hits);

  return { allowed: true, remaining: limitRpm - hits.length };
}

export function cleanupRateLimiter() {
  const windowStart = Date.now() - WINDOW_SIZE_MS;
  for (const [key, hits] of hitCounts.entries()) {
    const freshHits = hits.filter((t) => t > windowStart);
    if (freshHits.length === 0) {
      hitCounts.delete(key);
    } else {
      hitCounts.set(key, freshHits);
    }
  }
}
