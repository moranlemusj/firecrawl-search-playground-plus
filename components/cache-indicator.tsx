"use client";

import { useSyncExternalStore } from "react";
import { cacheSize, clearCache, subscribeToCache } from "@/lib/cache/store";

export function CacheIndicator() {
  const size = useSyncExternalStore(
    subscribeToCache,
    () => cacheSize(),
    () => 0,
  );

  return (
    <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
      <span>
        Cache: <strong className="tabular-nums text-foreground">{size}</strong>{" "}
        {size === 1 ? "query" : "queries"}
      </span>
      {size > 0 && (
        <button
          type="button"
          onClick={() => clearCache()}
          className="underline-offset-2 hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}
