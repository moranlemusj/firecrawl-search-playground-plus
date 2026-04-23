"use client";

import { useState, useTransition } from "react";
import { SearchForm } from "@/components/search-form";
import { searchAction } from "@/app/actions/search";
import { buildRawBody } from "@/lib/firecrawl";
import { defaultFormState, type SearchActionData, type SearchFormState } from "@/lib/types";

type ResultState =
  | { ok: true; data: SearchActionData }
  | { ok: false; error: string };

export function Playground() {
  const [state, setState] = useState<SearchFormState>(() => defaultFormState());
  const [result, setResult] = useState<ResultState | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = () => {
    startTransition(async () => {
      const res = await searchAction(state);
      setResult(res);
    });
  };

  const rawBody = buildRawBody(state);

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 gap-6 p-6 md:grid-cols-[380px_minmax(0,1fr)]">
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
        <DebugPanel title="Request body (live)" body={rawBody} />
        <ResultsPanel result={result} isPending={isPending} />
      </section>
    </main>
  );
}

function DebugPanel({ title, body }: { title: string; body: unknown }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="mb-2 text-sm font-medium">{title}</div>
      <pre className="overflow-x-auto rounded bg-muted p-3 text-xs leading-relaxed">
        {JSON.stringify(body, null, 2)}
      </pre>
    </div>
  );
}

function ResultsPanel({
  result,
  isPending,
}: {
  result: ResultState | null;
  isPending: boolean;
}) {
  if (!result) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        {isPending
          ? "Running…"
          : "Run a search to see results. The results panel shows the raw API response as JSON for now — Phase 4 adds the real list."}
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

  const { data } = result;
  const webCount = data.results.web?.length ?? 0;
  const newsCount = data.results.news?.length ?? 0;
  const imgCount = data.results.images?.length ?? 0;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card p-4 text-sm">
        <div className="flex flex-wrap gap-4 text-muted-foreground">
          <span>
            <strong className="text-foreground">{webCount}</strong> web
          </span>
          <span>
            <strong className="text-foreground">{newsCount}</strong> news
          </span>
          <span>
            <strong className="text-foreground">{imgCount}</strong> images
          </span>
          <span>
            <strong className="text-foreground">{data.timingMs}ms</strong>
          </span>
          {data.creditsUsed !== undefined && (
            <span>
              <strong className="text-foreground">{data.creditsUsed}</strong>{" "}
              credits
            </span>
          )}
        </div>
      </div>
      <DebugPanel title="Raw response data" body={data.results} />
    </div>
  );
}
