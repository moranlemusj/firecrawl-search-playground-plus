"use client";

import { useState } from "react";
import {
  colorForOriginalPosition,
  movementSummary,
  scoreColor,
  type MovementSummary,
} from "@/lib/rerank/utils";
import type { RerankItem } from "@/lib/rerank/cohere";

export type RerankDisplayResult = {
  url?: string;
  title?: string;
  description?: string;
  markdown?: string;
};

export type RerankComparisonProps = {
  original: RerankDisplayResult[];
  reranked: RerankItem[];
  rerankTimingMs: number;
  label?: string;
};

export function RerankComparison({
  original,
  reranked,
  rerankTimingMs,
  label,
}: RerankComparisonProps) {
  const summary = movementSummary(original, reranked);

  return (
    <div className="space-y-3">
      <SummaryBar summary={summary} timingMs={rerankTimingMs} label={label} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Column title={`Firecrawl${label ? ` · ${label}` : ""} (default order)`}>
          {original.map((r, i) => (
            <RerankCard
              key={`o-${i}-${r.url ?? ""}`}
              result={r}
              originalPosition={i}
            />
          ))}
        </Column>
        <Column title={`Cohere Rerank${label ? ` · ${label}` : ""}`}>
          {reranked.map((item, i) => {
            const r = original[item.index];
            if (!r) return null;
            return (
              <RerankCard
                key={`r-${i}-${r.url ?? ""}`}
                result={r}
                originalPosition={item.index}
                relevanceScore={item.relevanceScore}
              />
            );
          })}
        </Column>
      </div>
    </div>
  );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-2">
      <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function SummaryBar({
  summary,
  timingMs,
  label,
}: {
  summary: MovementSummary;
  timingMs: number;
  label?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {label && (
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
        )}
        <span className="text-muted-foreground">
          <strong className="text-emerald-600 tabular-nums">
            {summary.movedUp}
          </strong>{" "}
          moved up
        </span>
        <span className="text-muted-foreground">
          <strong className="text-rose-600 tabular-nums">
            {summary.movedDown}
          </strong>{" "}
          moved down
        </span>
        <span className="text-muted-foreground">
          <strong className="text-foreground tabular-nums">
            {summary.unchanged}
          </strong>{" "}
          unchanged
        </span>
        <span className="text-muted-foreground">
          avg delta:{" "}
          <strong className="text-foreground tabular-nums">
            {summary.avgDelta.toFixed(2)}
          </strong>
        </span>
        <span className="ml-auto text-muted-foreground tabular-nums">
          +{timingMs}ms rerank
        </span>
      </div>
    </div>
  );
}

function RerankCard({
  result,
  originalPosition,
  relevanceScore,
}: {
  result: RerankDisplayResult;
  originalPosition: number;
  relevanceScore?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const color = colorForOriginalPosition(originalPosition);
  const hasMarkdown = Boolean(result.markdown);

  const onCardClick = (e: React.MouseEvent) => {
    if (!hasMarkdown) return;
    const target = e.target as HTMLElement;
    if (target.closest("a")) return;
    setExpanded((v) => !v);
  };

  return (
    <article
      onClick={onCardClick}
      className={`flex items-start gap-3 rounded-lg border bg-card p-4 ${hasMarkdown ? "cursor-pointer hover:bg-muted/30" : ""}`}
    >
      <span
        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium tabular-nums ${color}`}
        aria-label={`Firecrawl position ${originalPosition + 1}`}
      >
        {originalPosition + 1}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate font-medium text-foreground hover:underline"
          >
            {result.title ?? result.url}
          </a>
          {relevanceScore !== undefined && (
            <span
              className={`shrink-0 text-xs font-medium tabular-nums ${scoreColor(relevanceScore)}`}
              aria-label={`Cohere relevance score ${relevanceScore.toFixed(3)}`}
            >
              {relevanceScore.toFixed(3)}
            </span>
          )}
        </div>
        <div className="truncate text-xs text-muted-foreground">{result.url}</div>
        {result.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {result.description}
          </p>
        )}
        {hasMarkdown && (
          <div className="pt-1">
            {expanded && (
              <pre className="mb-1 max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded bg-muted/50 p-2 text-xs leading-relaxed text-muted-foreground">
                {result.markdown}
              </pre>
            )}
            <span className="text-xs text-muted-foreground">
              {expanded ? "Click to collapse" : "Click to expand scraped content"}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
