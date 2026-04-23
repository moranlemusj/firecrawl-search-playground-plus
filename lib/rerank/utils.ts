import type { NewsResult, WebResult } from "../types";
import type { RerankItem } from "./cohere";

export const RERANK_MARKDOWN_SLICE = 500;

export function buildRerankText(
  result: WebResult,
  includeMarkdown = true,
): string {
  const parts = [result.url, result.title ?? "", result.description ?? ""];
  if (includeMarkdown && result.markdown) {
    parts.push(result.markdown.slice(0, RERANK_MARKDOWN_SLICE));
  }
  return parts.filter((p) => p.length > 0).join("\n");
}

export function buildRerankTextForNews(result: NewsResult): string {
  return [result.url ?? "", result.title ?? "", result.snippet ?? ""]
    .filter((p) => p.length > 0)
    .join("\n");
}

export type MovementSummary = {
  movedUp: number;
  movedDown: number;
  unchanged: number;
  avgDelta: number;
};

export function movementSummary(
  original: readonly unknown[],
  reranked: RerankItem[],
): MovementSummary {
  const newPositionByOriginal = new Map<number, number>();
  reranked.forEach((item, newPos) => {
    newPositionByOriginal.set(item.index, newPos);
  });

  let movedUp = 0;
  let movedDown = 0;
  let unchanged = 0;
  let totalDelta = 0;
  let counted = 0;

  for (let originalPos = 0; originalPos < original.length; originalPos++) {
    const newPos = newPositionByOriginal.get(originalPos);
    if (newPos === undefined) continue;
    counted++;
    const delta = originalPos - newPos;
    totalDelta += Math.abs(delta);
    if (delta > 0) movedUp++;
    else if (delta < 0) movedDown++;
    else unchanged++;
  }

  return {
    movedUp,
    movedDown,
    unchanged,
    avgDelta: counted ? totalDelta / counted : 0,
  };
}

const PALETTE = [
  "bg-red-100 text-red-900 border-red-300",
  "bg-orange-100 text-orange-900 border-orange-300",
  "bg-amber-100 text-amber-900 border-amber-300",
  "bg-lime-100 text-lime-900 border-lime-300",
  "bg-green-100 text-green-900 border-green-300",
  "bg-emerald-100 text-emerald-900 border-emerald-300",
  "bg-teal-100 text-teal-900 border-teal-300",
  "bg-cyan-100 text-cyan-900 border-cyan-300",
  "bg-sky-100 text-sky-900 border-sky-300",
  "bg-blue-100 text-blue-900 border-blue-300",
  "bg-indigo-100 text-indigo-900 border-indigo-300",
  "bg-violet-100 text-violet-900 border-violet-300",
  "bg-purple-100 text-purple-900 border-purple-300",
  "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300",
  "bg-pink-100 text-pink-900 border-pink-300",
  "bg-rose-100 text-rose-900 border-rose-300",
  "bg-zinc-200 text-zinc-900 border-zinc-300",
];

export function colorForOriginalPosition(originalPos: number): string {
  return PALETTE[originalPos % PALETTE.length];
}

export function scoreColor(score: number): string {
  if (score >= 0.8) return "text-emerald-600";
  if (score >= 0.5) return "text-amber-600";
  return "text-rose-600";
}
