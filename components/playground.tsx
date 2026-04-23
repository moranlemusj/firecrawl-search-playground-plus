"use client";

import { useState, useTransition } from "react";
import { SearchForm } from "@/components/search-form";
import { ResultsList } from "@/components/results-list";
import { RerankComparison } from "@/components/rerank-comparison";
import { CodeSnippetPanel } from "@/components/code-snippet-panel";
import { CacheBanner } from "@/components/cache-banner";
import { searchAction } from "@/app/actions/search";
import { rerankAction, type RerankActionData } from "@/app/actions/rerank";
import { embedAction } from "@/app/actions/embed";
import {
  buildRerankText,
  buildRerankTextForNews,
} from "@/lib/rerank/utils";
import { buildRawBody } from "@/lib/firecrawl";
import { extractFilters } from "@/lib/cache/filters";
import { findBestMatch } from "@/lib/cache/similarity";
import {
  getEntries,
  putEntry,
  resolveToData,
  type CacheEntry,
  type CacheEntryData,
} from "@/lib/cache/store";
import {
  defaultFormState,
  type FirecrawlSearchResponse,
  type NewsResult,
  type SearchActionData,
  type SearchFormState,
  type WebResult,
} from "@/lib/types";

type ResultState =
  | { ok: true; data: SearchActionData }
  | { ok: false; error: string };

type RerankState =
  | { ok: true; data: RerankActionData }
  | { ok: false; error: string };

type PerSourceRerank = {
  web?: RerankState;
  news?: RerankState;
};

type CacheHitInfo = {
  prevQuery: string;
  similarity: number;
  ageMs: number;
};

export function Playground() {
  const [state, setState] = useState<SearchFormState>(() => defaultFormState());
  const [result, setResult] = useState<ResultState | null>(null);
  const [rerankResult, setRerankResult] = useState<PerSourceRerank>({});
  const [snapshot, setSnapshot] = useState<SearchFormState | null>(null);
  const [cacheHit, setCacheHit] = useState<CacheHitInfo | null>(null);
  const [isPending, startTransition] = useTransition();
  const fromCache = cacheHit !== null;

  const runFreshSearch = (submitState: SearchFormState) =>
    startTransition(async () => {
      setCacheHit(null);

      let embedding: number[] | null = null;
      if (submitState.cache) {
        const emb = await embedAction(submitState.query);
        if (emb.ok) embedding = emb.data;
      }

      const res = await searchAction(submitState);
      setResult(res);
      setSnapshot(submitState);

      let rerank: PerSourceRerank = {};
      if (res.ok && submitState.rerank) {
        rerank = await runRerankPair(
          submitState.query,
          res.data.results,
          submitState.scrape && submitState.rerankUsesScraped,
        );
        setRerankResult(rerank);
      } else {
        setRerankResult({});
      }

      if (submitState.cache && res.ok && embedding) {
        putEntry({
          kind: "data",
          query: submitState.query,
          embedding,
          filters: extractFilters(submitState),
          searchData: res.data.results,
          rerank: packCachedRerank(rerank),
          creditsUsed: res.data.creditsUsed,
          timestamp: Date.now(),
        });
      }
    });

  const onSubmit = () => {
    const submitState = state;

    if (!submitState.cache) {
      runFreshSearch(submitState);
      return;
    }

    startTransition(async () => {
      const emb = await embedAction(submitState.query);
      if (!emb.ok) {
        runFreshSearch(submitState);
        return;
      }
      const embedding = emb.data;
      const filters = extractFilters(submitState);
      const allEntries = getEntries();
      const match = findBestMatch(
        embedding,
        filters,
        allEntries,
        submitState.cacheThreshold,
      );
      const canonical = match ? resolveToData(match.entry, allEntries) : null;

      if (!match || !canonical) {
        const res = await searchAction(submitState);
        setResult(res);
        setSnapshot(submitState);
        setCacheHit(null);

        let rerank: PerSourceRerank = {};
        if (res.ok && submitState.rerank) {
          rerank = await runRerankPair(
            submitState.query,
            res.data.results,
            submitState.scrape && submitState.rerankUsesScraped,
          );
          setRerankResult(rerank);
        } else {
          setRerankResult({});
        }

        if (res.ok) {
          putEntry({
            kind: "data",
            query: submitState.query,
            embedding,
            filters,
            searchData: res.data.results,
            rerank: packCachedRerank(rerank),
            creditsUsed: res.data.creditsUsed,
            timestamp: Date.now(),
          });
        }
        return;
      }

      renderCacheHit(match.entry, canonical, match.similarity, submitState);

      let updatedCanonical: CacheEntryData = canonical;
      if (submitState.rerank && !hasCachedRerankFor(canonical, submitState)) {
        const rerank = await runRerankPair(
          submitState.query,
          canonical.searchData,
          submitState.scrape && submitState.rerankUsesScraped,
        );
        setRerankResult(rerank);
        updatedCanonical = {
          ...canonical,
          rerank: packCachedRerank(rerank),
          timestamp: Date.now(),
        };
        putEntry(updatedCanonical);
      }

      if (submitState.query === updatedCanonical.query) {
        putEntry({ ...updatedCanonical, timestamp: Date.now() });
      } else {
        putEntry({
          kind: "alias",
          query: submitState.query,
          embedding,
          filters,
          targetQuery: updatedCanonical.query,
          timestamp: Date.now(),
        });
      }
    });
  };

  const renderCacheHit = (
    matched: CacheEntry,
    canonical: CacheEntryData,
    similarity: number,
    submitState: SearchFormState,
  ) => {
    setResult({
      ok: true,
      data: {
        results: canonical.searchData,
        timingMs: 0,
        rawRequestBody: buildRawBody(submitState),
        creditsUsed: canonical.creditsUsed,
      },
    });
    setSnapshot(submitState);
    setCacheHit({
      prevQuery: matched.query,
      similarity,
      ageMs: Date.now() - matched.timestamp,
    });
    if (submitState.rerank && canonical.rerank) {
      setRerankResult(unpackCachedRerank(canonical.rerank));
    } else {
      setRerankResult({});
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="grid min-h-[60vh] grid-cols-1 gap-6 md:grid-cols-[380px_minmax(0,1fr)]">
        <aside className="rounded-lg border bg-card p-5">
          <h1 className="mb-4 text-lg font-semibold">Search Relevance Lab</h1>
          <SearchForm
            state={state}
            setState={setState}
            onSubmit={onSubmit}
            isPending={isPending}
          />
        </aside>

        <section className="space-y-4">
          {cacheHit && snapshot && (
            <CacheBanner
              prevQuery={cacheHit.prevQuery}
              similarity={cacheHit.similarity}
              ageMs={cacheHit.ageMs}
              onRunFresh={() => {
                setCacheHit(null);
                runFreshSearch(snapshot);
              }}
              onDismiss={() => setCacheHit(null)}
            />
          )}
          <ResultsArea
            result={result}
            rerankResult={rerankResult}
            snapshot={snapshot}
            formState={state}
            setState={setState}
            isPending={isPending}
            fromCache={fromCache}
          />
        </section>
      </div>

      <CodeSnippetPanel state={state} />
    </main>
  );
}

function packCachedRerank(rr: PerSourceRerank): CacheEntryData["rerank"] {
  const web = rr.web?.ok ? rr.web.data : undefined;
  const news = rr.news?.ok ? rr.news.data : undefined;
  if (!web && !news) return undefined;
  return { web, news };
}

function unpackCachedRerank(
  cached: NonNullable<CacheEntryData["rerank"]>,
): PerSourceRerank {
  const out: PerSourceRerank = {};
  if (cached.web) out.web = { ok: true, data: cached.web };
  if (cached.news) out.news = { ok: true, data: cached.news };
  return out;
}

function hasCachedRerankFor(
  entry: CacheEntryData,
  submitState: SearchFormState,
): boolean {
  if (!entry.rerank) return false;
  const hasWeb = (entry.searchData.web?.length ?? 0) === 0 || !!entry.rerank.web;
  const hasNews =
    !submitState.sources.includes("news") ||
    !!entry.rerank.news ||
    (entry.searchData.news?.length ?? 0) === 0;
  return hasWeb && hasNews;
}

async function runRerankPair(
  query: string,
  results: FirecrawlSearchResponse["data"],
  includeScraped: boolean,
): Promise<PerSourceRerank> {
  const webResults: WebResult[] = results.web ?? [];
  const newsResults: NewsResult[] = results.news ?? [];
  const [webRr, newsRr] = await Promise.all([
    webResults.length
      ? rerankAction(
          query,
          webResults.map((r) => buildRerankText(r, includeScraped)),
        )
      : Promise.resolve(undefined),
    newsResults.length
      ? rerankAction(query, newsResults.map(buildRerankTextForNews))
      : Promise.resolve(undefined),
  ]);
  return { web: webRr, news: newsRr };
}

function ResultsArea({
  result,
  rerankResult,
  snapshot,
  formState,
  setState,
  isPending,
  fromCache,
}: {
  result: ResultState | null;
  rerankResult: PerSourceRerank;
  snapshot: SearchFormState | null;
  formState: SearchFormState;
  setState: React.Dispatch<React.SetStateAction<SearchFormState>>;
  isPending: boolean;
  fromCache: boolean;
}) {
  if (!result) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        {isPending ? "Running…" : "Run a search to see results."}
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm text-destructive">
        {result.error}
      </div>
    );
  }

  if (!snapshot) return null;

  const webResults = result.data.results.web ?? [];
  const newsResults = result.data.results.news ?? [];
  const showWebRerank = snapshot.rerank && webResults.length > 0;
  const showNewsRerank = snapshot.rerank && newsResults.length > 0;

  const webOverride = showWebRerank
    ? rerankOverride({
        label: "Web",
        rerank: rerankResult.web,
        original: webResults,
      })
    : undefined;

  const newsOverride = showNewsRerank
    ? rerankOverride({
        label: "News",
        rerank: rerankResult.news,
        original: newsResults.map((n) => ({
          url: n.url,
          title: n.title,
          description: n.snippet,
        })),
      })
    : undefined;

  return (
    <ResultsList
      data={result.data}
      formState={formState}
      setState={setState}
      webOverride={webOverride}
      newsOverride={newsOverride}
      fromCache={fromCache}
    />
  );
}

function rerankOverride({
  label,
  rerank,
  original,
}: {
  label: string;
  rerank: RerankState | undefined;
  original: Array<{ url?: string; title?: string; description?: string }>;
}): React.ReactNode {
  if (!rerank) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        Reranking {label}…
      </div>
    );
  }
  if (!rerank.ok) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm text-destructive">
        Rerank {label} failed: {rerank.error}
      </div>
    );
  }
  return (
    <RerankComparison
      original={original}
      reranked={rerank.data.reranked}
      rerankTimingMs={rerank.data.timingMs}
      label={label}
    />
  );
}
