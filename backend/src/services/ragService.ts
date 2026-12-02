import { prisma } from '../lib/prisma';

// ─── EMBEDDING CONFIG ────────────────────────────────────────────────────────
// Gemini gemini-embedding-001 produces 3072-dimensional vectors (FREE tier)
// Discovered via live API listing: models/gemini-embedding-001, models/gemini-embedding-2
const EMBEDDING_DIM = 3072;
const GEMINI_MODEL = 'models/gemini-embedding-001'; // ✅ confirmed working
const GEMINI_API_V1 = 'https://generativelanguage.googleapis.com/v1';

export interface ChunkSearchResult {
  id: string;
  title: string | null;
  content: string;
  metadata: any;
  similarity: number;
}

// ─── GEMINI EMBEDDING GENERATOR (via v1 REST API) ───────────────────────────
export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured for vector embeddings.');
  }

  const res = await fetch(
    `${GEMINI_API_V1}/${GEMINI_MODEL}:embedContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GEMINI_MODEL,
        content: { parts: [{ text: text.replace(/\n/g, ' ').slice(0, 2048) }] },
      }),
    }
  );

  const data = (await res.json()) as any;
  if (!res.ok || !data.embedding?.values) {
    throw new Error(data.error?.message ?? `Gemini embedding error: HTTP ${res.status}`);
  }
  return data.embedding.values as number[];
}

// ─── VECTOR SIMILARITY SEARCH ($queryRaw + cosine distance) ──────────────────
/**
 * High-performance cosine similarity search using pgvector operator (<=>).
 * Falls back to in-process JS computation if pgvector is unavailable.
 */
export async function searchSimilarChunks(
  queryEmbedding: number[],
  topK: number = 5,
  minSimilarity: number = 0.2
): Promise<ChunkSearchResult[]> {
  try {
    // Try pgvector $queryRaw first (fastest, index-accelerated)
    const vectorLiteral = `[${queryEmbedding.join(',')}]`;

    const results = await prisma.$queryRaw<
      { id: string; title: string | null; content: string; metadata: any; similarity: number }[]
    >`
      SELECT
        id,
        title,
        content,
        metadata,
        1 - (embedding::vector <=> ${vectorLiteral}::vector(${EMBEDDING_DIM})) AS similarity
      FROM "DocumentChunk"
      WHERE 1 - (embedding::vector <=> ${vectorLiteral}::vector(${EMBEDDING_DIM})) >= ${minSimilarity}
      ORDER BY similarity DESC
      LIMIT ${topK};
    `;

    return results;
  } catch (pgErr: any) {
    // pgvector not available — fallback to application-level cosine similarity
    console.warn('[RAG] pgvector unavailable, using JS cosine similarity:', pgErr.message?.slice(0, 60));
    return searchSimilarChunksJS(queryEmbedding, topK, minSimilarity);
  }
}

/**
 * Pure JS cosine similarity fallback (no pgvector required).
 */
async function searchSimilarChunksJS(
  queryEmbedding: number[],
  topK: number,
  minSimilarity: number
): Promise<ChunkSearchResult[]> {
  const prismaAny = prisma as any;
  const chunks: Array<{
    id: string;
    title: string | null;
    content: string;
    embedding: number[];
    metadata: any;
  }> = await prismaAny.documentChunk.findMany({ take: 200, orderBy: { createdAt: 'desc' } });

  return chunks
    .map((c) => ({ ...c, similarity: cosineSimilarity(queryEmbedding, c.embedding) }))
    .filter((c) => c.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  return normA === 0 || normB === 0 ? 0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ─── SEMANTIC TEXT SPLITTER ───────────────────────────────────────────────────
export function chunkText(
  text: string,
  chunkSize: number = 800,
  overlap: number = 150
): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + chunkSize;
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      if (breakPoint > start + chunkSize / 2) end = breakPoint + 1;
    }
    const chunk = text.slice(start, end).trim();
    if (chunk.length > 30) chunks.push(chunk);
    start = end - overlap;
  }

  return chunks;
}
