import { filtersEqual, type SearchFilters } from "./filters";
import type { CacheEntry } from "./store";

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export type CacheMatch = {
  entry: CacheEntry;
  similarity: number;
};

export function findBestMatch(
  queryEmbedding: number[],
  queryFilters: SearchFilters,
  entries: CacheEntry[],
  threshold: number,
): CacheMatch | null {
  let best: CacheMatch | null = null;
  for (const entry of entries) {
    if (!filtersEqual(entry.filters, queryFilters)) continue;
    const similarity = cosine(queryEmbedding, entry.embedding);
    if (similarity >= threshold && (best === null || similarity > best.similarity)) {
      best = { entry, similarity };
    }
  }
  return best;
}
