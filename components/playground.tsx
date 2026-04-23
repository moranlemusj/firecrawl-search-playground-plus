"use client";

import { useState, useTransition } from "react";
import { SearchForm } from "@/components/search-form";
import { ResultsList } from "@/components/results-list";
import { RerankComparison } from "@/components/rerank-comparison";
import { CodeSnippetPanel } from "@/components/code-snippet-panel";
import { searchAction } from "@/app/actions/search";
import { rerankAction, type RerankActionData } from "@/app/actions/rerank";
import {
  buildRerankText,
  buildRerankTextForNews,
} from "@/lib/rerank/utils";
import { defaultFormState, type SearchActionData, type SearchFormState } from "@/lib/types";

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

export function Playground() {
  const [state, setState] = useState<SearchFormState>(() => defaultFormState());
  const [result, setResult] = useState<ResultState | null>(null);
  const [rerankResult, setRerankResult] = useState<PerSourceRerank>({});
  const [snapshot, setSnapshot] = useState<SearchFormState | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = () => {
    const submitState = state;
    startTransition(async () => {
      const res = await searchAction(submitState);
      setResult(res);
      setSnapshot(submitState);

      if (res.ok && submitState.rerank) {
        const webResults = res.data.results.web ?? [];
        const newsResults = res.data.results.news ?? [];
        const [webRr, newsRr] = await Promise.all([
          webResults.length
            ? rerankAction(submitState.query, webResults.map(buildRerankText))
            : Promise.resolve(undefined),
          newsResults.length
            ? rerankAction(submitState.query, newsResults.map(buildRerankTextForNews))
            : Promise.resolve(undefined),
        ]);
        setRerankResult({ web: webRr, news: newsRr });
      } else {
        setRerankResult({});
      }
    });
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
          <ResultsArea
            result={result}
            rerankResult={rerankResult}
            snapshot={snapshot}
            formState={state}
            setState={setState}
            isPending={isPending}
          />
        </section>
      </div>

      <CodeSnippetPanel state={state} />
    </main>
  );
}

function ResultsArea({
  result,
  rerankResult,
  snapshot,
  formState,
  setState,
  isPending,
}: {
  result: ResultState | null;
  rerankResult: PerSourceRerank;
  snapshot: SearchFormState | null;
  formState: SearchFormState;
  setState: React.Dispatch<React.SetStateAction<SearchFormState>>;
  isPending: boolean;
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
