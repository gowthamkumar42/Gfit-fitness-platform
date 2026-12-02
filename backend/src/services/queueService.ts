import { Queue } from 'bullmq';
import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export let isRedisConnected = false;

export const redisConnection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: true,
  retryStrategy(times) {
    if (times > 3) {
      return null; // Stop reconnecting after 3 attempts to avoid ECONNREFUSED spam
    }
    return Math.min(times * 1000, 3000);
  },
});

redisConnection.on('connect', () => {
  isRedisConnected = true;
  console.log('⚡ [Redis] Connected successfully to', redisUrl);
});

redisConnection.on('error', (err) => {
  isRedisConnected = false;
  // Gracefully log warning instead of crashing with unhandled AggregateError
  console.warn('⚠️ [Redis] Offline or not running locally (BullMQ will be paused):', err.message);
});

export interface RagIngestionJobData {
  documentId: string;
  title?: string;
  content: string;
  metadata?: Record<string, any>;
}

export const ragIngestionQueue = new Queue<RagIngestionJobData>('rag-ingestion', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
  },
});

ragIngestionQueue.on('error', (err) => {
  // Gracefully handle queue-level error events without crashing process
  console.warn('⚠️ [Queue] ragIngestionQueue error:', err.message);
});
