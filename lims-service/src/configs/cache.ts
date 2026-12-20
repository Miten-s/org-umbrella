/** Cache for the resolved per-user access context (four joins otherwise). Invalidation is
 * ON WRITE, not TTL — revoking access must take effect now. */
import redisClient, { connectRedis } from "./redis.config";

export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  /** `ttlSeconds` bounds staleness for data this service can't actively invalidate —
   * e.g. platform Super Admin status, which changes on the platform's own Roles screen
   * with no channel back into this cache. LIMS-native access (lims_users, roles, groups)
   * is still invalidated immediately on write, not TTL-bound — omit ttlSeconds for those. */
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  /** Drops every key starting with `prefix` — used for broad invalidations. */
  delPrefix(prefix: string): Promise<void>;
  clear(): Promise<void>;
}

/** A Redis failure is a cache miss, never a request failure: permissions are then
 * resolved from their source on every request until Redis is back. */
const tolerate = async <T>(
  operation: string,
  run: (client: NonNullable<typeof redisClient>) => Promise<T>,
  fallback: T
): Promise<T> => {
  if (!redisClient) return fallback;
  if (!redisClient.isReady) {
    await connectRedis();
    return fallback;
  }
  try {
    return await run(redisClient);
  } catch (error) {
    console.error(
      `cache ${operation} failed, continuing without cache:`,
      error
    );
    return fallback;
  }
};

class RedisCache implements CacheStore {
  async get<T>(key: string): Promise<T | null> {
    return tolerate(
      "get",
      async (client) => {
        const data = await client.get(key);
        return data ? (JSON.parse(data) as T) : null;
      },
      null
    );
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await tolerate(
      "set",
      async (client) => {
        const json = JSON.stringify(value);
        if (ttlSeconds) {
          await client.set(key, json, { EX: ttlSeconds });
        } else {
          await client.set(key, json);
        }
      },
      undefined
    );
  }

  async del(key: string): Promise<void> {
    await tolerate(
      "del",
      async (client) => {
        await client.del(key);
      },
      undefined
    );
  }

  async delPrefix(prefix: string): Promise<void> {
    await tolerate(
      "delPrefix",
      async (client) => {
        const keys = await client.keys(`${prefix}*`);
        if (keys.length > 0) await client.del(keys);
      },
      undefined
    );
  }

  async clear(): Promise<void> {
    await tolerate(
      "clear",
      async (client) => {
        await client.flushDb();
      },
      undefined
    );
  }
}

export const cache: CacheStore = new RedisCache();

export default cache;
