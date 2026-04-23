import { describe, expect, test } from "vitest";
import {
  chipsFromState,
  getDomain,
  removeChip,
  timeFilterLabel,
  truncateMarkdown,
} from "./results-utils";
import { defaultFormState, type SearchFormState } from "./types";

const base = (overrides: Partial<SearchFormState> = {}): SearchFormState => ({
  ...defaultFormState(),
  ...overrides,
});

describe("getDomain", () => {
  test("strips protocol and www prefix", () => {
    expect(getDomain("https://www.example.com/foo/bar")).toBe("example.com");
  });
  test("ignores port", () => {
    expect(getDomain("https://example.com:8080/x")).toBe("example.com");
  });
  test("preserves subdomains other than www", () => {
    expect(getDomain("https://docs.firecrawl.dev/x")).toBe("docs.firecrawl.dev");
  });
  test("returns input on malformed URL", () => {
    expect(getDomain("not-a-url")).toBe("not-a-url");
  });
});

describe("truncateMarkdown", () => {
  test("returns short string unchanged", () => {
    expect(truncateMarkdown("hello", 200)).toBe("hello");
  });
  test("appends ellipsis when over limit", () => {
    const long = "a".repeat(300);
    const out = truncateMarkdown(long, 200);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(201);
  });
  test("breaks at the last space when one exists late in the slice", () => {
    const text = "the quick brown fox jumps over the lazy dog and runs away fast";
    const out = truncateMarkdown(text, 25);
    expect(out).toBe("the quick brown fox…");
  });
  test("falls back to hard cut when no late-enough space exists", () => {
    const text = `${"x".repeat(100)} hello`;
    const out = truncateMarkdown(text, 50);
    expect(out).toBe(`${"x".repeat(50)}…`);
  });
});

describe("timeFilterLabel", () => {
  test("any → null (no chip)", () => {
    expect(timeFilterLabel({ kind: "any" })).toBeNull();
  });
  test("preset values → friendly labels", () => {
    expect(timeFilterLabel({ kind: "preset", value: "w" })).toBe("Past week");
    expect(timeFilterLabel({ kind: "preset", value: "h" })).toBe("Past hour");
  });
  test("custom with both dates → range string", () => {
    expect(
      timeFilterLabel({ kind: "custom", from: "01/01/2024", to: "12/31/2024" }),
    ).toBe("01/01/2024 → 12/31/2024");
  });
  test("custom with empty dates → 'Custom range'", () => {
    expect(timeFilterLabel({ kind: "custom", from: "", to: "" })).toBe(
      "Custom range",
    );
  });
});

describe("chipsFromState", () => {
  test("default state surfaces rerank + cache chips (both on by default)", () => {
    expect(chipsFromState(defaultFormState()).map((c) => c.id)).toEqual([
      "rerank",
      "cache",
    ]);
  });
  test("non-default sources surface as chips", () => {
    expect(chipsFromState(base({ sources: ["web", "news"] })).map((c) => c.id))
      .toEqual(["source:web", "source:news", "rerank", "cache"]);
  });
  test("only-news (no web) still surfaces a chip", () => {
    expect(chipsFromState(base({ sources: ["news"] })).map((c) => c.id)).toEqual([
      "source:news",
      "rerank",
      "cache",
    ]);
  });
  test("categories, time filter, toggles all surface", () => {
    const chips = chipsFromState(
      base({
        categories: ["github", "pdf"],
        timeFilter: { kind: "preset", value: "w" },
        location: "Paris,France",
        country: "FR",
        scrape: true,
        rerank: true,
        cache: true,
      }),
    );
    const ids = chips.map((c) => c.id);
    expect(ids).toEqual([
      "category:github",
      "category:pdf",
      "time",
      "location",
      "country",
      "scrape",
      "rerank",
      "cache",
    ]);
    expect(chips.find((c) => c.id === "time")?.label).toBe("Past week");
    expect(chips.find((c) => c.id === "location")?.label).toBe("Paris,France");
  });
});

describe("removeChip", () => {
  test("removing a source chip drops just that source", () => {
    const out = removeChip(base({ sources: ["web", "news", "images"] }), "source:news");
    expect(out.sources).toEqual(["web", "images"]);
  });
  test("removing a category chip drops just that category", () => {
    const out = removeChip(base({ categories: ["github", "pdf"] }), "category:github");
    expect(out.categories).toEqual(["pdf"]);
  });
  test("removing 'time' resets to {kind: 'any'}", () => {
    const out = removeChip(
      base({ timeFilter: { kind: "preset", value: "w" } }),
      "time",
    );
    expect(out.timeFilter).toEqual({ kind: "any" });
  });
  test("removing flag chips toggles them off", () => {
    const out = removeChip(base({ scrape: true, rerank: true, cache: true }), "rerank");
    expect(out).toMatchObject({ scrape: true, rerank: false, cache: true });
  });
  test("unknown id is a no-op", () => {
    const s = base({ scrape: true });
    expect(removeChip(s, "no-such-chip")).toEqual(s);
  });
});
