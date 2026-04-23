import { describe, expect, test } from "vitest";
import { cosine, findBestMatch } from "./similarity";
import type { SearchFilters } from "./filters";
import type { CacheEntry } from "./store";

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

describe("cosine", () => {
  test("identical vectors → 1", () => {
    expect(cosine([1, 0], [1, 0])).toBe(1);
  });
  test("orthogonal vectors → 0", () => {
    expect(cosine([1, 0], [0, 1])).toBe(0);
  });
  test("opposite vectors → -1", () => {
    expect(cosine([1, 0], [-1, 0])).toBe(-1);
  });
  test("scaled vector is unaffected (normalized)", () => {
    expect(cosine([1, 1], [2, 2])).toBeCloseTo(1);
  });
  test("zero vector → 0 (no NaN)", () => {
    expect(cosine([0, 0, 0], [1, 2, 3])).toBe(0);
  });
  test("length mismatch → 0", () => {
    expect(cosine([1, 0], [1, 0, 0])).toBe(0);
  });
  test("empty vectors → 0", () => {
    expect(cosine([], [])).toBe(0);
  });
});

function entry(
  query: string,
  embedding: number[],
  filters: SearchFilters = defaultFilters,
): CacheEntry {
  return {
    kind: "data",
    query,
    embedding,
    filters,
    searchData: { web: [] },
    timestamp: 0,
  };
}

describe("findBestMatch", () => {
  test("returns null on empty cache", () => {
    expect(findBestMatch([1, 0], defaultFilters, [], 0.9)).toBeNull();
  });

  test("returns null when nothing meets threshold", () => {
    const entries = [entry("q", [0, 1])];
    expect(findBestMatch([1, 0], defaultFilters, entries, 0.9)).toBeNull();
  });

  test("returns the closest match when multiple entries qualify", () => {
    const entries = [
      entry("loose", [0.95, 0.05]),
      entry("tight", [0.999, 0.001]),
      entry("orth", [0, 1]),
    ];
    const match = findBestMatch([1, 0], defaultFilters, entries, 0.9);
    expect(match?.entry.query).toBe("tight");
    expect(match?.similarity).toBeGreaterThan(0.95);
  });

  test("rejects entries with different filters (same embedding)", () => {
    const entries = [
      entry("same", [1, 0], { ...defaultFilters, sources: ["news"] }),
    ];
    expect(findBestMatch([1, 0], defaultFilters, entries, 0.9)).toBeNull();
  });

  test("exactly-at-threshold matches are accepted", () => {
    const entries = [entry("q", [1, 0])];
    const match = findBestMatch([1, 0], defaultFilters, entries, 1.0);
    expect(match).not.toBeNull();
  });
});
