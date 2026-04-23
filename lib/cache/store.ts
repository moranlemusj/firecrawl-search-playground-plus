import type { FirecrawlSearchResponse } from "../types";
import { filtersEqual, type SearchFilters } from "./filters";

export const CACHE_KEY = "frc:searchcache:v2";
export const CACHE_MAX_ENTRIES = 50;

export type CachedRerank = {
  web?: { reranked: Array<{ index: number; relevanceScore: number }>; timingMs: number };
  news?: { reranked: Array<{ index: number; relevanceScore: number }>; timingMs: number };
};

type CacheEntryBase = {
  query: string;
  embedding: number[];
  filters: SearchFilters;
  timestamp: number;
};

export type CacheEntryData = CacheEntryBase & {
  kind: "data";
  searchData: FirecrawlSearchResponse["data"];
  rerank?: CachedRerank;
  creditsUsed?: number;
};

export type CacheEntryAlias = CacheEntryBase & {
  kind: "alias";
  targetQuery: string;
};

export type CacheEntry = CacheEntryData | CacheEntryAlias;

type StoreShape = {
  version: 2;
  entries: CacheEntry[];
};

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readRaw(): StoreShape {
  if (!hasStorage()) return { version: 2, entries: [] };
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return { version: 2, entries: [] };
    const parsed = JSON.parse(raw) as StoreShape;
    if (parsed && parsed.version === 2 && Array.isArray(parsed.entries)) {
      return parsed;
    }
    return { version: 2, entries: [] };
  } catch {
    return { version: 2, entries: [] };
  }
}

function writeRaw(entries: CacheEntry[]): void {
  if (!hasStorage()) return;
  let list = entries;
  while (list.length > 0) {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ version: 2, entries: list }),
      );
      return;
    } catch (err) {
      if (isQuotaError(err)) {
        list = list.slice(0, -1);
      } else {
        return;
      }
    }
  }
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.message.toLowerCase().includes("quota")
  );
}

function sameKey(a: CacheEntry, b: CacheEntry): boolean {
  return a.query === b.query && filtersEqual(a.filters, b.filters);
}

export function getEntries(): CacheEntry[] {
  return readRaw().entries;
}

export function putEntry(entry: CacheEntry): void {
  const existing = readRaw().entries.filter((e) => !sameKey(e, entry));
  const next = [entry, ...existing].slice(0, CACHE_MAX_ENTRIES);
  writeRaw(next);
  notify();
}

export function clearCache(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
  notify();
}

export function cacheSize(): number {
  return readRaw().entries.length;
}

export function resolveToData(
  entry: CacheEntry,
  entries: CacheEntry[],
): CacheEntryData | null {
  if (entry.kind === "data") return entry;
  const target = entries.find(
    (e): e is CacheEntryData =>
      e.kind === "data" &&
      e.query === entry.targetQuery &&
      filtersEqual(e.filters, entry.filters),
  );
  return target ?? null;
}

const listeners = new Set<() => void>();

export function subscribeToCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(): void {
  for (const listener of listeners) listener();
}
