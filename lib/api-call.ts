import type { ActionResult } from "./types";

export type ApiCallOptions<T> = {
  url: string;
  apiKey: string | undefined;
  body: unknown;
  missingKeyError: string;
  parse: (json: unknown) => ActionResult<T>;
  errorPrefix: string;
  timeoutMs?: number;
};

export async function apiCall<T>({
  url,
  apiKey,
  body,
  missingKeyError,
  parse,
  errorPrefix,
  timeoutMs = 30_000,
}: ApiCallOptions<T>): Promise<ActionResult<T>> {
  if (!apiKey) return { ok: false, error: missingKeyError };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        error: `${errorPrefix} HTTP ${res.status}: ${text.slice(0, 300) || res.statusText}`,
      };
    }

    const json = (await res.json()) as unknown;
    return parse(json);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : `Unknown ${errorPrefix} error`,
    };
  }
}
