"use server";

import { rerank, type RerankItem } from "@/lib/rerank/cohere";
import { buildRerankText } from "@/lib/rerank/utils";
import type { ActionResult, WebResult } from "@/lib/types";

export type RerankActionData = {
  reranked: RerankItem[];
  timingMs: number;
};

export async function rerankAction(
  query: string,
  results: WebResult[],
): Promise<ActionResult<RerankActionData>> {
  if (!results.length) {
    return { ok: true, data: { reranked: [], timingMs: 0 } };
  }

  const docs = results.map(buildRerankText);
  const start = performance.now();
  const res = await rerank(query, docs);
  const timingMs = Math.round(performance.now() - start);

  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, data: { reranked: res.data, timingMs } };
}
