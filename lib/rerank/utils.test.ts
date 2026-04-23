import { describe, expect, test } from "vitest";
import {
  buildRerankText,
  colorForOriginalPosition,
  movementSummary,
  RERANK_MARKDOWN_SLICE,
  scoreColor,
} from "./utils";
import type { WebResult } from "../types";
import type { RerankItem } from "./cohere";

const web = (overrides: Partial<WebResult> = {}): WebResult => ({
  url: "https://example.com",
  title: "Example",
  description: "Example description",
  ...overrides,
});

describe("buildRerankText", () => {
  test("url + title + description joined by newlines (url first for domain match)", () => {
    expect(buildRerankText(web())).toBe(
      "https://example.com\nExample\nExample description",
    );
  });
  test("appends first N chars of markdown when present", () => {
    const long = "x".repeat(800);
    const out = buildRerankText(web({ markdown: long }));
    expect(out).toBe(
      `https://example.com\nExample\nExample description\n${"x".repeat(RERANK_MARKDOWN_SLICE)}`,
    );
  });
  test("omits empty fields (no leading/trailing/double newlines)", () => {
    expect(
      buildRerankText(
        web({ url: "", title: undefined, description: undefined, markdown: "body" }),
      ),
    ).toBe("body");
  });
});

describe("movementSummary", () => {
  const docs = (n: number) => Array.from({ length: n }, (_, i) => web({ url: `u${i}` }));
  const reranked = (order: number[]): RerankItem[] =>
    order.map((index) => ({ index, relevanceScore: 0 }));

  test("identity ordering → all unchanged, zero delta", () => {
    const out = movementSummary(docs(5), reranked([0, 1, 2, 3, 4]));
    expect(out).toEqual({ movedUp: 0, movedDown: 0, unchanged: 5, avgDelta: 0 });
  });
  test("full reversal counts all moves and computes avg delta", () => {
    const out = movementSummary(docs(4), reranked([3, 2, 1, 0]));
    expect(out.movedUp).toBe(2);
    expect(out.movedDown).toBe(2);
    expect(out.unchanged).toBe(0);
    expect(out.avgDelta).toBe(2);
  });
  test("mixed: one swap of positions 0 and 1", () => {
    const out = movementSummary(docs(5), reranked([1, 0, 2, 3, 4]));
    expect(out).toEqual({ movedUp: 1, movedDown: 1, unchanged: 3, avgDelta: 2 / 5 });
  });
  test("empty inputs are safe", () => {
    expect(movementSummary([], [])).toEqual({ movedUp: 0, movedDown: 0, unchanged: 0, avgDelta: 0 });
  });
});

describe("colorForOriginalPosition", () => {
  test("returns a Tailwind class string for every input", () => {
    expect(colorForOriginalPosition(0)).toMatch(/^bg-/);
    expect(colorForOriginalPosition(50)).toMatch(/^bg-/);
  });
  test("same position → same color (stable across calls)", () => {
    expect(colorForOriginalPosition(7)).toBe(colorForOriginalPosition(7));
  });
  test("distinct low positions → distinct colors", () => {
    const colors = new Set([0, 1, 2, 3, 4, 5].map(colorForOriginalPosition));
    expect(colors.size).toBe(6);
  });
});

describe("scoreColor", () => {
  test("≥0.8 → emerald", () => {
    expect(scoreColor(0.85)).toBe("text-emerald-600");
    expect(scoreColor(1)).toBe("text-emerald-600");
  });
  test("≥0.5 and <0.8 → amber", () => {
    expect(scoreColor(0.5)).toBe("text-amber-600");
    expect(scoreColor(0.79)).toBe("text-amber-600");
  });
  test("<0.5 → rose", () => {
    expect(scoreColor(0.49)).toBe("text-rose-600");
    expect(scoreColor(0)).toBe("text-rose-600");
  });
});
