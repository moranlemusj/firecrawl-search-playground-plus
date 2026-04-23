import type { ActionResult } from "../types";

export const COHERE_RERANK_URL = "https://api.cohere.com/v2/rerank";
export const COHERE_RERANK_MODEL = "rerank-v3.5";

export type RerankItem = {
  index: number;
  relevanceScore: number;
};

export async function rerank(
  query: string,
  docs: string[],
  apiKey: string | undefined = process.env.COHERE_API_KEY,
): Promise<ActionResult<RerankItem[]>> {
  if (!apiKey) return { ok: false, error: "COHERE_API_KEY is not set" };
  if (!query.trim()) return { ok: false, error: "Query is required" };
  if (!docs.length) return { ok: true, data: [] };

  try {
    const res = await fetch(COHERE_RERANK_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: COHERE_RERANK_MODEL,
        query,
        documents: docs,
        top_n: docs.length,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        error: `Cohere HTTP ${res.status}: ${text.slice(0, 300) || res.statusText}`,
      };
    }

    const json = (await res.json()) as {
      results: Array<{ index: number; relevance_score: number }>;
    };
    return {
      ok: true,
      data: json.results.map((r) => ({
        index: r.index,
        relevanceScore: r.relevance_score,
      })),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown rerank error",
    };
  }
}
