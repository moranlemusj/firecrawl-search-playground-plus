"use client";

import { useState, useTransition } from "react";
import { SearchForm } from "@/components/search-form";
import { ResultsList } from "@/components/results-list";
import { searchAction } from "@/app/actions/search";
import { buildRawBody } from "@/lib/firecrawl";
import { defaultFormState, type SearchActionData, type SearchFormState } from "@/lib/types";

type ResultState =
  | { ok: true; data: SearchActionData }
  | { ok: false; error: string };

export function Playground() {
  const [state, setState] = useState<SearchFormState>(() => defaultFormState());
  const [result, setResult] = useState<ResultState | null>(null);
  const [snapshot, setSnapshot] = useState<SearchFormState | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = () => {
    const submitState = state;
    startTransition(async () => {
      const res = await searchAction(submitState);
      setResult(res);
      setSnapshot(submitState);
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
        <ResultsArea
          result={result}
          snapshot={snapshot}
          setState={setState}
          isPending={isPending}
        />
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

function ResultsArea({
  result,
  snapshot,
  setState,
  isPending,
}: {
  result: ResultState | null;
  snapshot: SearchFormState | null;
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

  return <ResultsList data={result.data} snapshot={snapshot} setState={setState} />;
}
