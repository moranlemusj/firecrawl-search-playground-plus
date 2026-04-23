"use client";

import { Button } from "@/components/ui/button";

export type CacheBannerProps = {
  prevQuery: string;
  similarity: number;
  ageMs: number;
  onRunFresh: () => void;
  onDismiss: () => void;
};

export function CacheBanner({
  prevQuery,
  similarity,
  ageMs,
  onRunFresh,
  onDismiss,
}: CacheBannerProps) {
  const pct = (similarity * 100).toFixed(0);
  const age = formatAge(ageMs);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-sky-300 bg-sky-50 p-3 text-sm dark:border-sky-900 dark:bg-sky-950/30">
      <div className="min-w-0 flex-1">
        <div className="font-medium text-sky-900 dark:text-sky-200">
          Cached match found
        </div>
        <div className="truncate text-xs text-sky-800/80 dark:text-sky-300/80">
          Reusing results from &ldquo;{prevQuery}&rdquo; — {pct}% similar, {age} ago.
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onRunFresh}>
          Run fresh search
        </Button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
          aria-label="Dismiss banner"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

function formatAge(ms: number): string {
  if (ms < 60_000) return `${Math.max(1, Math.round(ms / 1000))}s`;
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr`;
  const days = Math.round(hours / 24);
  return `${days} d`;
}
