import { apiCall } from "../api-call";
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
  if (!query.trim()) return { ok: false, error: "Query is required" };
  if (!docs.length) return { ok: true, data: [] };

  return apiCall<RerankItem[]>({
    url: COHERE_RERANK_URL,
    apiKey,
    missingKeyError: "COHERE_API_KEY is not set",
    errorPrefix: "Cohere",
    body: {
      model: COHERE_RERANK_MODEL,
      query,
      documents: docs,
      top_n: docs.length,
    },
    parse: (json) => {
      const typed = json as {
        results?: Array<{ index: number; relevance_score: number }>;
      };
      if (!typed.results) {
        return { ok: false, error: "Cohere rerank returned no results" };
      }
      return {
        ok: true,
        data: typed.results.map((r) => ({
          index: r.index,
          relevanceScore: r.relevance_score,
        })),
      };
    },
  });
}
