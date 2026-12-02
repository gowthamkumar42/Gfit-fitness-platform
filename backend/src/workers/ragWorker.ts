import { Worker, Job } from 'bullmq';
import { prisma } from '../lib/prisma';
import { redisConnection, RagIngestionJobData } from '../services/queueService';
import { chunkText, generateEmbedding } from '../services/ragService';

const prismaAny = prisma as any;

export const ragWorker = new Worker<RagIngestionJobData>(
  'rag-ingestion',
  async (job: Job<RagIngestionJobData>) => {
    const { title, content, metadata } = job.data;
    console.log(`[RAG Worker] ▶ Job ${job.id}: "${title ?? 'Untitled'}"`);

    // 1. Semantic chunking with overlap
    const chunks = chunkText(content, 800, 150);
    console.log(`[RAG Worker] Split into ${chunks.length} semantic chunks.`);

    // 2. Embed each chunk using Gemini text-embedding-004 (free 768-dim)
    //    Process in batches of 5 to respect free tier rate limits
    const BATCH_SIZE = 5;
    let stored = 0;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (chunk, batchIdx) => {
          const chunkIndex = i + batchIdx;
          try {
            const embedding = await generateEmbedding(chunk);

            await prismaAny.documentChunk.create({
              data: {
                title: title ?? null,
                content: chunk,
                embedding, // Float[] (768-dim from Gemini or deterministic fallback)
                metadata: {
                  ...(metadata ?? {}),
                  chunkIndex,
                  totalChunks: chunks.length,
                  source: title ?? 'manual',
                  ingestedAt: new Date().toISOString(),
                },
              },
            });
            stored++;
          } catch (chunkErr: any) {
            console.error(`[RAG Worker] Failed chunk ${chunkIndex}:`, chunkErr.message);
          }
        })
      );

      // Rate limit courtesy delay for Gemini free tier (1req/s limit)
      if (i + BATCH_SIZE < chunks.length) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }

    console.log(`[RAG Worker] ✅ Job ${job.id}: ${stored}/${chunks.length} chunks stored.`);
    return { stored, total: chunks.length };
  },
  {
    connection: redisConnection,
    concurrency: 2,
    limiter: { max: 5, duration: 10000 }, // max 5 jobs per 10 seconds
  }
);

ragWorker.on('completed', (job, result) => {
  console.log(`[RAG Worker] ✅ Job ${job.id} completed:`, result);
});

ragWorker.on('failed', (job, err) => {
  console.error(`[RAG Worker] ❌ Job ${job?.id} failed:`, err.message);
});

ragWorker.on('stalled', (jobId) => {
  console.warn(`[RAG Worker] ⚠️ Job ${jobId} stalled.`);
});

ragWorker.on('error', (err) => {
  console.warn(`[RAG Worker] ⚠️ Worker Redis connection error:`, err.message);
});
