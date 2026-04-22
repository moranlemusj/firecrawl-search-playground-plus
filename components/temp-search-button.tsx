"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { searchAction } from "@/app/actions/search";
import { defaultFormState } from "@/lib/types";

export function TempSearchButton() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<string>("");

  const run = () => {
    startTransition(async () => {
      const result = await searchAction({
        ...defaultFormState(),
        query: "firecrawl",
        limit: 5,
      });
      console.log("[searchAction result]", result);
      if (result.ok) {
        const n = result.data.results.web?.length ?? 0;
        setStatus(`OK — ${n} web result(s) in ${result.data.timingMs}ms. Check console.`);
      } else {
        setStatus(`Error: ${result.error}`);
      }
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={run} disabled={isPending}>
        {isPending ? "Searching…" : "Run test search"}
      </Button>
      {status && <p className="text-xs text-zinc-500">{status}</p>}
    </div>
  );
}
