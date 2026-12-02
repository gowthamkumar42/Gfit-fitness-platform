import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { runAgentStream } from '../services/agentService';
import { ragIngestionQueue, isRedisConnected } from '../services/queueService';

// ─── POST /api/agent/chat (SSE Streaming) ────────────────────────────────────
export async function handleAgentStreamRequest(req: Request, res: Response): Promise<void> {
  const { prompt } = req.body;
  const userId = (req as any).user?.id;

  if (!prompt?.trim()) {
    res.status(400).json({ error: '`prompt` field is required.' });
    return;
  }

  if (!userId) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  // ── Set SSE Headers ──────────────────────────────────────────────────────
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Nginx: disable response buffering
  res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL ?? '*');
  res.flushHeaders();

  const sendSSE = (type: string, data: any) => {
    try {
      res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
      (res as any).flush?.(); // flush for streaming
    } catch {
      // client disconnected
    }
  };

  // Heartbeat to keep connection alive
  const heartbeat = setInterval(() => {
    try { res.write(': ping\n\n'); } catch { clearInterval(heartbeat); }
  }, 15000);

  let fullReply = '';
  try {
    await runAgentStream(userId, prompt.trim(), (event) => {
      if (event.type === 'token' && typeof event.payload === 'string') {
        fullReply += event.payload;
      }
      sendSSE(event.type, event.payload);
    });

    if (fullReply.trim()) {
      await prisma.chatMessage
        .createMany({
          data: [
            { userId, role: 'user', content: prompt.trim() },
            { userId, role: 'assistant', content: fullReply.trim() },
          ],
        })
        .catch(() => {});
    }
  } catch (err: any) {
    console.error('[Agent SSE] Fatal error:', err.message);
    sendSSE('error', err.message ?? 'Agent execution failed.');
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
}

// ─── POST /api/agent/ingest (BullMQ Queue) ───────────────────────────────────
export async function handleIngestDocument(req: Request, res: Response): Promise<void> {
  const { title, content, metadata } = req.body;

  if (!content?.trim()) {
    res.status(400).json({ error: '`content` field is required.' });
    return;
  }

  if (content.length > 500_000) {
    res.status(413).json({ error: 'Content too large. Max 500,000 characters per document.' });
    return;
  }

  try {
    if (!isRedisConnected) {
      // In-process fallback when Redis is offline
      const { chunkText, generateEmbedding } = await import('../services/ragService');
      const prismaAny = prisma as any;
      const chunks = chunkText(content.trim(), 800, 150);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const embedding = await generateEmbedding(chunk);
        await prismaAny.documentChunk.create({
          data: {
            title: title?.trim() ?? null,
            content: chunk,
            embedding,
            metadata: { ...(metadata ?? {}), chunkIndex: i },
          },
        });
      }

      res.status(200).json({
        success: true,
        message: 'Document ingested directly (in-memory mode).',
        storedChunks: chunks.length,
      });
      return;
    }

    const job = await ragIngestionQueue.add(
      'ingest-document',
      {
        documentId: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title?.trim() ?? 'Untitled',
        content: content.trim(),
        metadata: metadata ?? {},
      },
      {
        priority: 1,
        attempts: 3,
        backoff: { type: 'exponential', delay: 3000 },
      }
    );

    res.status(202).json({
      success: true,
      message: 'Document queued for vector ingestion.',
      jobId: job.id,
      estimatedChunks: Math.ceil(content.length / 650),
    });
  } catch (err: any) {
    console.error('[Ingest] Queue error:', err.message);
    res.status(503).json({
      error: 'Ingestion error: ' + err.message,
    });
  }
}

// ─── GET /api/agent/chunks (list stored knowledge) ──────────────────────────
export async function handleListChunks(req: Request, res: Response): Promise<void> {
  try {
    const prismaAny = prisma as any;

    const chunks = await prismaAny.documentChunk.findMany({
      select: { id: true, title: true, content: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, count: chunks.length, chunks });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

// ─── GET /api/agent/history ──────────────────────────────────────────────────
export async function handleGetAgentHistory(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const messages = await prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      take: 50,
      select: { id: true, role: true, content: true, createdAt: true },
    });

    res.json({ success: true, messages });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

// ─── DELETE /api/agent/history ───────────────────────────────────────────────
export async function handleClearAgentHistory(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    await prisma.chatMessage.deleteMany({ where: { userId } });
    res.json({ success: true, message: 'Chat history cleared.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
