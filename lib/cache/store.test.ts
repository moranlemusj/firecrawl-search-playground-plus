import { beforeEach, describe, expect, test } from "vitest";
import {
  cacheSize,
  clearCache,
  getEntries,
  putEntry,
  resolveToData,
  CACHE_KEY,
  CACHE_MAX_ENTRIES,
  type CacheEntry,
} from "./store";
import type { SearchFilters } from "./filters";

const defaultFilters: SearchFilters = {
  limit: 10,
  sources: ["web"],
  categories: [],
  timeFilter: { kind: "any" },
  sortByDate: false,
  location: "",
  country: "",
  scrape: false,
  rerankUsesScraped: true,
};

function makeEntry(
  overrides: Partial<CacheEntry> & { query: string },
): CacheEntry {
  return {
    kind: "data",
    query: overrides.query,
    embedding: overrides.embedding ?? [1, 0, 0],
    filters: overrides.filters ?? defaultFilters,
    searchData: "searchData" in overrides && overrides.searchData ? overrides.searchData : { web: [] },
    rerank: "rerank" in overrides ? overrides.rerank : undefined,
    creditsUsed: "creditsUsed" in overrides ? overrides.creditsUsed : undefined,
    timestamp: overrides.timestamp ?? Date.now(),
  } as CacheEntry;
}

class MemoryStorage {
  private data = new Map<string, string>();
  private quota = Infinity;
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (this.currentSize() - (this.data.get(k)?.length ?? 0) + v.length > this.quota) {
      const err = new Error("quota exceeded");
      err.name = "QuotaExceededError";
      throw err;
    }
    this.data.set(k, v);
  }
  removeItem(k: string): void {
    this.data.delete(k);
  }
  clear(): void {
    this.data.clear();
  }
  setQuota(q: number) {
    this.quota = q;
  }
  currentSize(): number {
    let n = 0;
    for (const v of this.data.values()) n += v.length;
    return n;
  }
  raw(): string | null {
    return this.data.get(CACHE_KEY) ?? null;
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  (globalThis as unknown as { window: { localStorage: MemoryStorage } }).window = {
    localStorage: storage,
  };
});

describe("putEntry + getEntries", () => {
  test("empty store returns []", () => {
    expect(getEntries()).toEqual([]);
    expect(cacheSize()).toBe(0);
  });

  test("put then get round-trips the entry", () => {
    const entry = makeEntry({ query: "hello" });
    putEntry(entry);
    const out = getEntries();
    expect(out).toHaveLength(1);
    expect(out[0].query).toBe("hello");
    expect(cacheSize()).toBe(1);
  });

  test("newest entry is first (LRU head)", () => {
    putEntry(makeEntry({ query: "a", timestamp: 1 }));
    putEntry(makeEntry({ query: "b", timestamp: 2 }));
    putEntry(makeEntry({ query: "c", timestamp: 3 }));
    expect(getEntries().map((e) => e.query)).toEqual(["c", "b", "a"]);
  });

  test("putting same query+filters moves it to head (no duplicate)", () => {
    putEntry(makeEntry({ query: "a", timestamp: 1 }));
    putEntry(makeEntry({ query: "b", timestamp: 2 }));
    putEntry(makeEntry({ query: "a", timestamp: 3 }));
    const qs = getEntries().map((e) => e.query);
    expect(qs).toEqual(["a", "b"]);
    expect(getEntries()[0].timestamp).toBe(3);
  });

  test("same query but different filters coexist", () => {
    putEntry(makeEntry({ query: "a" }));
    putEntry(
      makeEntry({
        query: "a",
        filters: { ...defaultFilters, sources: ["news"] },
      }),
    );
    expect(getEntries()).toHaveLength(2);
  });

  test("caps at CACHE_MAX_ENTRIES, evicting oldest", () => {
    for (let i = 0; i < CACHE_MAX_ENTRIES + 5; i++) {
      putEntry(makeEntry({ query: `q${i}`, timestamp: i }));
    }
    const entries = getEntries();
    expect(entries).toHaveLength(CACHE_MAX_ENTRIES);
    expect(entries[0].query).toBe(`q${CACHE_MAX_ENTRIES + 4}`);
    expect(entries.at(-1)?.query).toBe("q5");
  });
});

describe("clearCache", () => {
  test("removes all entries", () => {
    putEntry(makeEntry({ query: "a" }));
    putEntry(makeEntry({ query: "b" }));
    clearCache();
    expect(getEntries()).toEqual([]);
    expect(cacheSize()).toBe(0);
  });
});

describe("QuotaExceededError handling", () => {
  test("evicts oldest entries until the write fits", () => {
    putEntry(makeEntry({ query: "old1", timestamp: 1 }));
    putEntry(makeEntry({ query: "old2", timestamp: 2 }));
    putEntry(makeEntry({ query: "old3", timestamp: 3 }));

    const currentSize = storage.currentSize();
    storage.setQuota(currentSize);

    putEntry(makeEntry({ query: "new", timestamp: 4 }));

    const queries = getEntries().map((e) => e.query);
    expect(queries[0]).toBe("new");
    expect(queries).not.toContain("old1");
  });

  test("if the single entry alone exceeds quota, the key is removed", () => {
    storage.setQuota(10);
    putEntry(
      makeEntry({ query: "too-big", embedding: Array(5000).fill(0.12345) }),
    );
    expect(storage.raw()).toBeNull();
    expect(getEntries()).toEqual([]);
  });
});

describe("corrupt storage recovery", () => {
  test("non-JSON payload returns empty list (no throw)", () => {
    storage.setItem(CACHE_KEY, "{not json");
    expect(getEntries()).toEqual([]);
  });

  test("wrong version is discarded", () => {
    storage.setItem(CACHE_KEY, JSON.stringify({ version: 0, entries: [] }));
    expect(getEntries()).toEqual([]);
  });
});

describe("resolveToData (alias resolution)", () => {
  test("data entry resolves to itself", () => {
    const data = makeEntry({ query: "canonical" });
    expect(resolveToData(data, [data])).toBe(data);
  });

  test("alias resolves to matching data entry", () => {
    const data = makeEntry({ query: "canonical" });
    const alias: CacheEntry = {
      kind: "alias",
      query: "paraphrase",
      embedding: [0.9, 0.1, 0],
      filters: defaultFilters,
      targetQuery: "canonical",
      timestamp: Date.now(),
    };
    expect(resolveToData(alias, [alias, data])?.query).toBe("canonical");
  });

  test("alias whose target was evicted resolves to null", () => {
    const alias: CacheEntry = {
      kind: "alias",
      query: "paraphrase",
      embedding: [0.9, 0.1, 0],
      filters: defaultFilters,
      targetQuery: "missing-canonical",
      timestamp: Date.now(),
    };
    expect(resolveToData(alias, [alias])).toBeNull();
  });

  test("alias only matches data with matching filters", () => {
    const data = makeEntry({
      query: "canonical",
      filters: { ...defaultFilters, sources: ["news"] },
    });
    const alias: CacheEntry = {
      kind: "alias",
      query: "paraphrase",
      embedding: [0.9, 0.1, 0],
      filters: defaultFilters,
      targetQuery: "canonical",
      timestamp: Date.now(),
    };
    expect(resolveToData(alias, [alias, data])).toBeNull();
  });
});
