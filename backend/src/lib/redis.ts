import EventEmitter from 'events';
import { redisConnection, isRedisConnected } from '../services/queueService';

/**
 * Cache-Aside Redis Manager for GFit.
 * Uses distributed Redis when connected, with graceful fallback to in-memory Map.
 */
class CacheManager extends EventEmitter {
  private inMemoryCache: Map<string, { value: string; expiry: number }> = new Map();

  /**
   * Cache-Aside Pattern Implementation (Track 4)
   * @param key Cache key string
   * @param ttlSeconds Time-to-live in seconds
   * @param fetchFn Data fetcher callback if cache miss occurs
   */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetchFn: () => Promise<T>
  ): Promise<T> {
    if (isRedisConnected) {
      try {
        const raw = await redisConnection.get(key);
        if (raw !== null) {
          return JSON.parse(raw) as T;
        }
      } catch {
        // Fall through to in-memory / fresh fetch
      }
    }

    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const freshData = await fetchFn();
    await this.set(key, freshData, ttlSeconds);
    return freshData;
  }

  get<T>(key: string): T | null {
    const item = this.inMemoryCache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      this.inMemoryCache.delete(key);
      return null;
    }

    try {
      return JSON.parse(item.value) as T;
    } catch {
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds: number): Promise<void> {
    const serialized = JSON.stringify(value);
    const expiry = Date.now() + ttlSeconds * 1000;
    this.inMemoryCache.set(key, {
      value: serialized,
      expiry,
    });

    if (isRedisConnected) {
      try {
        await redisConnection.set(key, serialized, 'EX', ttlSeconds);
      } catch {
        // Ignore Redis write error; in-memory cache still holds value
      }
    }
  }

  del(key: string): void {
    this.inMemoryCache.delete(key);
    if (isRedisConnected) {
      redisConnection.del(key).catch(() => {});
    }
  }
}

export const redisCache = new CacheManager();
