import type {
  ActionResult,
  FirecrawlSearchResponse,
  SearchActionData,
  SearchFormState,
  SearchRequestBody,
  TimeFilter,
} from "./types";

export const FIRECRAWL_SEARCH_URL = "https://api.firecrawl.dev/v2/search";

export function buildTbs(
  timeFilter: TimeFilter,
  sortByDate: boolean,
): string | undefined {
  const parts: string[] = [];
  if (sortByDate) parts.push("sbd:1");
  if (timeFilter.kind === "preset") {
    parts.push(`qdr:${timeFilter.value}`);
  } else if (timeFilter.kind === "custom") {
    parts.push(
      `cdr:1,cd_min:${timeFilter.from},cd_max:${timeFilter.to}`,
    );
  }
  return parts.length ? parts.join(",") : undefined;
}

export function buildRawBody(state: SearchFormState): SearchRequestBody {
  const body: SearchRequestBody = {
    query: state.query,
    limit: state.limit,
  };

  // Only include sources when it diverges from the API default of ["web"].
  if (
    state.sources.length > 0 &&
    !(state.sources.length === 1 && state.sources[0] === "web")
  ) {
    body.sources = state.sources;
  }

  if (state.categories.length > 0) {
    body.categories = state.categories.map((c) => ({ type: c }));
  }

  const tbs = buildTbs(state.timeFilter, state.sortByDate);
  if (tbs) body.tbs = tbs;

  if (state.location.trim()) body.location = state.location.trim();
  if (state.country.trim()) body.country = state.country.trim();

  if (state.scrape) {
    body.scrapeOptions = { formats: ["markdown"], onlyMainContent: true };
  }

  return body;
}

export async function searchFirecrawl(
  state: SearchFormState,
  apiKey: string | undefined = process.env.FIRECRAWL_API_KEY,
): Promise<ActionResult<SearchActionData>> {
  if (!apiKey) {
    return { ok: false, error: "FIRECRAWL_API_KEY is not set" };
  }
  if (!state.query.trim()) {
    return { ok: false, error: "Query is required" };
  }

  const body = buildRawBody(state);
  const start = performance.now();

  try {
    const res = await fetch(FIRECRAWL_SEARCH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });

    const timingMs = Math.round(performance.now() - start);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        error: `Firecrawl HTTP ${res.status}: ${text.slice(0, 300) || res.statusText}`,
      };
    }

    const json = (await res.json()) as FirecrawlSearchResponse;

    if (!json.success) {
      return { ok: false, error: "Firecrawl returned success=false" };
    }

    return {
      ok: true,
      data: {
        results: json.data,
        timingMs,
        rawRequestBody: body,
        creditsUsed: json.creditsUsed,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown fetch error",
    };
  }
}
