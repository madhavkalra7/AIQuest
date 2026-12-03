// Retrieval for Ask Ellie.
// Primary: dense retrieval (OpenAI text-embedding-3-small + cosine similarity).
// Fallback: keyword retrieval (IDF-weighted term overlap) when embeddings are unavailable.

import knowledge from './knowledge.json';
import { KnowledgeChunk, RetrievedChunk } from './types';
import { embedTexts, hasOpenAI } from '../ai/openai';

export const CHUNKS: KnowledgeChunk[] = (knowledge as { chunks: KnowledgeChunk[] }).chunks;

/** Minimum cosine similarity for a chunk to count as relevant (calibrated with scripts/tutor-eval.ts). */
export const EMBEDDING_THRESHOLD = 0.32;
/** Minimum share of the question's (IDF-weighted) words that must appear in a chunk. */
export const KEYWORD_THRESHOLD = 0.34;
/** Hybrid rule: a slightly weaker semantic match still counts if most of the question's key words appear in the chunk. */
export const HYBRID_MIN_COSINE = 0.25;
export const HYBRID_MIN_KEYWORD = 0.5;

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

// ---------- dense index ----------

let chunkVectors: number[][] | null = null;
let loading: Promise<number[][]> | null = null;

/** Embeds the knowledge base once per process (64 chunks = one API call). */
export function loadChunkVectors(embed: (t: string[]) => Promise<number[][]> = embedTexts): Promise<number[][]> {
  if (chunkVectors) return Promise.resolve(chunkVectors);
  if (!loading) {
    loading = embed(CHUNKS.map(c => `${c.title}\n${c.text}`))
      .then(v => { chunkVectors = v; return v; })
      .catch(err => { loading = null; throw err; });
  }
  return loading;
}

/** Test helper: forget the cached chunk vectors. */
export function resetVectorCache() { chunkVectors = null; loading = null; }

export function rankByVector(queryVec: number[], vectors: number[][], chunks: KnowledgeChunk[] = CHUNKS, k = 5): RetrievedChunk[] {
  return chunks
    .map((c, i) => ({ id: c.id, title: c.title, source: c.source, kind: c.kind, text: c.text, score: cosine(queryVec, vectors[i]) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ---------- keyword fallback ----------

const STOP = new Set(('a an the is are was were be to of in on for and or but what why how who when where which does do did can could ' +
  'should would i you me my your it its this that these those with from by about as at tell explain please ellie hey hi mean means').split(' '));

export function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/)
    .filter(w => w.length > 1 && !STOP.has(w))
    .map(w => w.replace(/(ings|ing|es|s)$/, '') || w);
}

let idf: Map<string, number> | null = null;
let chunkTokens: Set<string>[] | null = null;

function keywordIndex(chunks: KnowledgeChunk[]) {
  if (idf && chunkTokens && chunks === CHUNKS) return { idf, chunkTokens };
  const tokens = chunks.map(c => new Set(tokenize(`${c.title} ${c.text}`)));
  const df = new Map<string, number>();
  for (const set of tokens) for (const t of set) df.set(t, (df.get(t) || 0) + 1);
  const weights = new Map<string, number>();
  for (const [t, n] of df) weights.set(t, Math.log(1 + chunks.length / n));
  if (chunks === CHUNKS) { idf = weights; chunkTokens = tokens; }
  return { idf: weights, chunkTokens: tokens };
}

export function rankByKeywords(query: string, chunks: KnowledgeChunk[] = CHUNKS, k = 5): RetrievedChunk[] {
  const { idf: w, chunkTokens: toks } = keywordIndex(chunks);
  const q = [...new Set(tokenize(query))];
  const maxIdf = Math.log(1 + chunks.length);
  const total = q.reduce((s, t) => s + (w.get(t) ?? maxIdf), 0);
  if (!total) return [];
  return chunks
    .map((c, i) => ({
      id: c.id, title: c.title, source: c.source, kind: c.kind, text: c.text,
      score: q.reduce((s, t) => s + (toks[i].has(t) ? (w.get(t) || 0) : 0), 0) / total,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ---------- public API ----------

export interface RetrievalResult {
  mode: 'embedding' | 'keyword';
  threshold: number;
  candidates: RetrievedChunk[];
  relevant: RetrievedChunk[];
  error?: string;
}

export function isRelevant(cosineScore: number, keywordScore: number): boolean {
  return cosineScore >= EMBEDDING_THRESHOLD || (cosineScore >= HYBRID_MIN_COSINE && keywordScore >= HYBRID_MIN_KEYWORD);
}

export async function retrieve(
  query: string,
  embed: ((t: string[]) => Promise<number[][]>) | null = hasOpenAI() ? embedTexts : null,
  k = 5,
  topUse = 3,
): Promise<RetrievalResult> {
  let error: string | undefined;
  if (embed) {
    try {
      const [vectors, [qv]] = await Promise.all([loadChunkVectors(embed), embed([query])]);
      const kw = new Map(rankByKeywords(query, CHUNKS, CHUNKS.length).map(c => [c.id, c.score]));
      const candidates = rankByVector(qv, vectors, CHUNKS, k).map(c => ({ ...c, keyword: kw.get(c.id) ?? 0 }));
      return {
        mode: 'embedding', threshold: EMBEDDING_THRESHOLD, candidates,
        relevant: candidates.filter(c => isRelevant(c.score, c.keyword)).slice(0, topUse),
      };
    } catch (err: any) {
      error = String(err?.message || err).slice(0, 200);
    }
  }
  const candidates = rankByKeywords(query, CHUNKS, k);
  return {
    mode: 'keyword', threshold: KEYWORD_THRESHOLD, candidates, error,
    relevant: candidates.filter(c => c.score >= KEYWORD_THRESHOLD).slice(0, topUse),
  };
}
