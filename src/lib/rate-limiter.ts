// src/lib/rate-limiter.ts

/**
 * In-memory sliding window rate limiter.
 * In a multi-instance deployment (e.g. Vercel Edge / Heroku with many dynos),
 * you would swap this for a Redis-backed solution.
 * For single-instance, this is highly efficient.
 */

const WINDOW_SIZE_MS = 60 * 1000; // 1 minute window

// Map of apiKey -> array of timestamps
const hitCounts = new Map<string, number[]>();

export function checkRateLimit(apiKey: string, limitRpm: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const windowStart = now - WINDOW_SIZE_MS;

  // Get or initialize the hit list for this API key
  let hits = hitCounts.get(apiKey) || [];

  // Filter out hits older than our window
  hits = hits.filter(timestamp => timestamp > windowStart);

  if (hits.length >= limitRpm) {
    // Too many hits
    hitCounts.set(apiKey, hits); // Save the cleaned up array
    return { allowed: false, remaining: 0 };
  }

  // Record this hit
  hits.push(now);
  hitCounts.set(apiKey, hits);

  return { allowed: true, remaining: limitRpm - hits.length };
}

/**
 * Clears old data (can be run on an interval if memory is a concern)
 */
export function cleanupRateLimiter() {
  const windowStart = Date.now() - WINDOW_SIZE_MS;
  for (const [key, hits] of hitCounts.entries()) {
    const freshHits = hits.filter(t => t > windowStart);
    if (freshHits.length === 0) {
      hitCounts.delete(key);
    } else {
      hitCounts.set(key, freshHits);
    }
  }
}
