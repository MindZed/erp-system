/**
 * Lightweight in-memory TTL cache persisted on globalThis for hot ERP reads
 * over high-RTT database connections. Explicitly invalidated on mutations.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const g = globalThis as unknown as {
  __mzPerfCache?: Map<string, CacheEntry<unknown>>;
};

const store: Map<string, CacheEntry<unknown>> =
  g.__mzPerfCache ?? new Map<string, CacheEntry<unknown>>();

if (!g.__mzPerfCache) {
  g.__mzPerfCache = store;
}

export async function getCachedValue<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const existing = store.get(key) as CacheEntry<T> | undefined;
  const now = Date.now();
  if (existing && now < existing.expiresAt) {
    return existing.value;
  }

  const value = await loader();
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
  return value;
}

export function invalidateCacheKey(key: string) {
  store.delete(key);
}

export function invalidateCacheByPrefix(prefix: string) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function invalidateUserSecurityCache(userId?: string) {
  if (userId) {
    store.delete(`user:sec:${userId}`);
  } else {
    invalidateCacheByPrefix("user:sec:");
  }
}

export function invalidateDashboardCache() {
  invalidateCacheByPrefix("dashboard:");
}

export function invalidateAgencySettingsCache() {
  store.delete("agency:settings");
}

export function invalidateNotificationCache(userId?: string) {
  if (userId) {
    store.delete(`notif:unread:${userId}`);
  } else {
    invalidateCacheByPrefix("notif:unread:");
  }
}
