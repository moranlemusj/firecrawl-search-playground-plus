"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  ImageResultCard,
  NewsResultCard,
  WebResultCard,
} from "@/components/result-card";
import {
  chipsFromState,
  removeChip,
  type ChipDescriptor,
} from "@/lib/results-utils";
import type { SearchActionData, SearchFormState } from "@/lib/types";

export type ResultsListProps = {
  data: SearchActionData;
  formState: SearchFormState;
  setState: Dispatch<SetStateAction<SearchFormState>>;
  webOverride?: ReactNode;
  newsOverride?: ReactNode;
  fromCache?: boolean;
};

export function ResultsList({
  data,
  formState,
  setState,
  webOverride,
  newsOverride,
  fromCache,
}: ResultsListProps) {
  const chips = chipsFromState(formState);
  const webCount = data.results.web?.length ?? 0;
  const newsCount = data.results.news?.length ?? 0;
  const imgCount = data.results.images?.length ?? 0;

  const handleRemoveChip = (id: string) =>
    setState((prev) => removeChip(prev, id));

  return (
    <div className="space-y-4">
      <ResultsHeader
        webCount={webCount}
        newsCount={newsCount}
        imgCount={imgCount}
        timingMs={data.timingMs}
        creditsUsed={data.creditsUsed}
        chips={chips}
        onRemoveChip={handleRemoveChip}
        fromCache={fromCache}
      />

      {webCount === 0 && newsCount === 0 && imgCount === 0 && (
        <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          No results.
        </div>
      )}

      {webOverride !== undefined ? (
        webOverride
      ) : (
        webCount > 0 && (
          <Section title={`Web · ${webCount}`}>
            <div className="space-y-2">
              {data.results.web!.map((r, i) => (
                <WebResultCard key={`${i}-${r.url}`} result={r} />
              ))}
            </div>
          </Section>
        )
      )}

      {newsOverride !== undefined ? (
        newsOverride
      ) : (
        newsCount > 0 && (
          <Section title={`News · ${newsCount}`}>
            <div className="space-y-2">
              {data.results.news!.map((r, i) => (
                <NewsResultCard key={`${i}-${r.url ?? "n"}`} result={r} />
              ))}
            </div>
          </Section>
        )
      )}

      {imgCount > 0 && (
        <Section title={`Images · ${imgCount}`}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {data.results.images!.map((r, i) => (
              <ImageResultCard
                key={`${i}-${r.imageUrl ?? "i"}`}
                result={r}
              />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

type HeaderProps = {
  webCount: number;
  newsCount: number;
  imgCount: number;
  timingMs: number;
  creditsUsed?: number;
  chips: ChipDescriptor[];
  onRemoveChip: (id: string) => void;
  fromCache?: boolean;
};

function ResultsHeader({
  webCount,
  newsCount,
  imgCount,
  timingMs,
  creditsUsed,
  chips,
  onRemoveChip,
  fromCache,
}: HeaderProps) {
  return (
    <div className="rounded-lg border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-muted-foreground">
          <strong className="text-foreground tabular-nums">{webCount}</strong>{" "}
          web ·{" "}
          <strong className="text-foreground tabular-nums">{newsCount}</strong>{" "}
          news ·{" "}
          <strong className="text-foreground tabular-nums">{imgCount}</strong>{" "}
          images
        </span>
        <span className="text-muted-foreground tabular-nums">{timingMs}ms</span>
        {creditsUsed !== undefined && (
          <span className="text-muted-foreground tabular-nums">
            {creditsUsed} credits
          </span>
        )}
        {fromCache && (
          <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
            from cache
          </span>
        )}
        {chips.length > 0 && (
          <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onRemoveChip(chip.id)}
                className="group inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-xs hover:bg-muted"
                aria-label={`Remove ${chip.label} filter`}
              >
                {chip.label}
                <span className="text-muted-foreground group-hover:text-foreground">
                  ×
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}
