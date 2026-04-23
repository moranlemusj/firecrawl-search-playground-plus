"use client";

import { useState } from "react";
import { getDomain, truncateMarkdown } from "@/lib/results-utils";
import type { ImageResult, NewsResult, WebResult } from "@/lib/types";

function PositionBadge({ position }: { position?: number }) {
  return (
    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium tabular-nums text-muted-foreground">
      {position ?? "·"}
    </span>
  );
}

function ResultLink({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return <span>{children}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-foreground hover:underline"
    >
      {children}
    </a>
  );
}

export function WebResultCard({ result }: { result: WebResult }) {
  const [expanded, setExpanded] = useState(false);
  const hasMarkdown = Boolean(result.markdown);

  return (
    <article className="flex items-start gap-3 rounded-lg border bg-card p-4">
      <PositionBadge position={result.position} />
      <div className="min-w-0 flex-1 space-y-1">
        <ResultLink href={result.url}>
          {result.title ?? result.url}
        </ResultLink>
        <div className="truncate text-xs text-muted-foreground">
          {result.url}
        </div>
        {result.description && (
          <p className="text-sm text-muted-foreground">{result.description}</p>
        )}
        {hasMarkdown && (
          <div className="pt-2">
            {!expanded && (
              <p className="rounded bg-muted/50 p-2 text-xs leading-relaxed text-muted-foreground">
                {truncateMarkdown(result.markdown ?? "", 200)}
              </p>
            )}
            {expanded && (
              <pre className="max-h-72 overflow-y-auto rounded bg-muted/50 p-2 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {result.markdown}
              </pre>
            )}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-xs text-foreground underline-offset-2 hover:underline"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function NewsResultCard({ result }: { result: NewsResult }) {
  return (
    <article className="flex items-start gap-3 rounded-lg border bg-card p-4">
      <PositionBadge position={result.position} />
      <div className="min-w-0 flex-1 space-y-1">
        <ResultLink href={result.url}>
          {result.title ?? result.url ?? "(no title)"}
        </ResultLink>
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {result.url && <span>{getDomain(result.url)}</span>}
          {result.url && result.date && <span>·</span>}
          {result.date && <span>{result.date}</span>}
        </div>
        {result.snippet && (
          <p className="text-sm text-muted-foreground">{result.snippet}</p>
        )}
      </div>
    </article>
  );
}

export function ImageResultCard({ result }: { result: ImageResult }) {
  if (!result.imageUrl) return null;
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={result.imageUrl}
        alt={result.title ?? ""}
        className="h-32 w-full rounded-md object-cover bg-muted"
        loading="lazy"
      />
      {result.title && (
        <span className="absolute inset-x-0 bottom-0 truncate rounded-b-md bg-black/60 px-2 py-1 text-xs text-white">
          {result.title}
        </span>
      )}
    </>
  );
  return (
    <div className="relative overflow-hidden rounded-md">
      {result.url ? (
        <a href={result.url} target="_blank" rel="noopener noreferrer">
          {inner}
        </a>
      ) : (
        inner
      )}
    </div>
  );
}
