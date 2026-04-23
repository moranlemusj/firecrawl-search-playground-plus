import {
  CATEGORY_LABELS,
  SOURCE_LABELS,
  TIME_PRESET_LABELS,
} from "./labels";
import type {
  CategoryType,
  SearchFormState,
  Source,
  TimeFilter,
} from "./types";

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function truncateMarkdown(md: string, max = 200): string {
  if (md.length <= max) return md;
  const slice = md.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

export function timeFilterLabel(tf: TimeFilter): string | null {
  if (tf.kind === "any") return null;
  if (tf.kind === "preset") return TIME_PRESET_LABELS[tf.value];
  if (!tf.from && !tf.to) return "Custom range";
  return `${tf.from || "?"} → ${tf.to || "?"}`;
}

export type ChipDescriptor = {
  id: string;
  label: string;
};

export function chipsFromState(state: SearchFormState): ChipDescriptor[] {
  const chips: ChipDescriptor[] = [];

  const sourcesDiverge =
    state.sources.length > 1 ||
    (state.sources.length === 1 && state.sources[0] !== "web");
  if (sourcesDiverge) {
    for (const s of state.sources) {
      chips.push({ id: `source:${s}`, label: SOURCE_LABELS[s] });
    }
  }

  for (const c of state.categories) {
    chips.push({ id: `category:${c}`, label: CATEGORY_LABELS[c] });
  }

  const timeLabel = timeFilterLabel(state.timeFilter);
  if (timeLabel) chips.push({ id: "time", label: timeLabel });

  if (state.sortByDate) chips.push({ id: "sortByDate", label: "Sort by date" });

  if (state.location.trim()) {
    chips.push({ id: "location", label: state.location.trim() });
  }
  if (state.country.trim()) {
    chips.push({ id: "country", label: state.country.trim() });
  }

  if (state.scrape) chips.push({ id: "scrape", label: "Scrape" });
  if (state.rerank) chips.push({ id: "rerank", label: "Rerank" });
  if (state.cache) chips.push({ id: "cache", label: "Cache" });

  return chips;
}

export function removeChip(
  state: SearchFormState,
  id: string,
): SearchFormState {
  if (id.startsWith("source:")) {
    const value = id.slice("source:".length) as Source;
    return { ...state, sources: state.sources.filter((s) => s !== value) };
  }
  if (id.startsWith("category:")) {
    const value = id.slice("category:".length) as CategoryType;
    return {
      ...state,
      categories: state.categories.filter((c) => c !== value),
    };
  }
  switch (id) {
    case "time":
      return { ...state, timeFilter: { kind: "any" } };
    case "sortByDate":
      return { ...state, sortByDate: false };
    case "location":
      return { ...state, location: "" };
    case "country":
      return { ...state, country: "" };
    case "scrape":
      return { ...state, scrape: false };
    case "rerank":
      return { ...state, rerank: false };
    case "cache":
      return { ...state, cache: false };
    default:
      return state;
  }
}
