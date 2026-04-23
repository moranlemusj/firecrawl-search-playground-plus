"use server";

import { apiCall } from "@/lib/api-call";
import type { ActionResult } from "@/lib/types";

const COHERE_EMBED_URL = "https://api.cohere.com/v2/embed";
const COHERE_EMBED_MODEL = "embed-v4.0";

export async function embedAction(
  text: string,
): Promise<ActionResult<number[]>> {
  if (!text.trim()) return { ok: false, error: "Text is required" };

  return apiCall<number[]>({
    url: COHERE_EMBED_URL,
    apiKey: process.env.COHERE_API_KEY,
    missingKeyError: "COHERE_API_KEY is not set",
    errorPrefix: "Cohere embed",
    timeoutMs: 20_000,
    body: {
      model: COHERE_EMBED_MODEL,
      texts: [text],
      input_type: "search_query",
      embedding_types: ["float"],
    },
    parse: (json) => {
      const typed = json as { embeddings?: { float?: number[][] } };
      const vector = typed.embeddings?.float?.[0];
      if (!vector) {
        return { ok: false, error: "Cohere embed returned no vector" };
      }
      return { ok: true, data: vector };
    },
  });
}
