"use client";

import type { Dispatch, FormEvent, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { CacheIndicator } from "@/components/cache-indicator";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  SOURCE_LABELS,
  SOURCE_ORDER,
  TIME_PRESET_LABELS,
  TIME_PRESET_ORDER,
} from "@/lib/labels";
import type {
  CategoryType,
  SearchFormState,
  Source,
  TimeFilter,
  TimeSelectValue,
} from "@/lib/types";

const COUNTRIES: Array<{ code: string; name: string }> = [
  { code: "ANY", name: "Any" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
  { code: "FI", name: "Finland" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "CN", name: "China" },
  { code: "IN", name: "India" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AR", name: "Argentina" },
  { code: "ZA", name: "South Africa" },
  { code: "NZ", name: "New Zealand" },
];

const TIME_OPTIONS: Array<{ value: TimeSelectValue; label: string }> = [
  { value: "any", label: "Any time" },
  ...TIME_PRESET_ORDER.map((value) => ({
    value,
    label: TIME_PRESET_LABELS[value],
  })),
  { value: "custom", label: "Custom range" },
];

const SOURCES: Array<{ value: Source; label: string }> = SOURCE_ORDER.map(
  (value) => ({ value, label: SOURCE_LABELS[value] }),
);

const CATEGORIES: Array<{ value: CategoryType; label: string }> =
  CATEGORY_ORDER.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export function timeFilterToSelectValue(tf: TimeFilter): TimeSelectValue {
  if (tf.kind === "any") return "any";
  if (tf.kind === "preset") return tf.value;
  return "custom";
}

export function selectValueToTimeFilter(
  v: TimeSelectValue,
  current: TimeFilter,
): TimeFilter {
  if (v === "any") return { kind: "any" };
  if (v === "custom") {
    return current.kind === "custom"
      ? current
      : { kind: "custom", from: "", to: "" };
  }
  return { kind: "preset", value: v };
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MDY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function isoToMdy(iso: string): string {
  const match = ISO_DATE.exec(iso);
  if (!match) return "";
  const [, y, m, d] = match;
  return `${m}/${d}/${y}`;
}

export function mdyToIso(mdy: string): string {
  const match = MDY_DATE.exec(mdy);
  if (!match) return "";
  const [, m, d, y] = match;
  return `${y}-${m}-${d}`;
}

export type SearchFormProps = {
  state: SearchFormState;
  setState: Dispatch<SetStateAction<SearchFormState>>;
  onSubmit: () => void;
  isPending: boolean;
};

export function SearchForm({
  state,
  setState,
  onSubmit,
  isPending,
}: SearchFormProps) {
  const update = <K extends keyof SearchFormState>(
    key: K,
    value: SearchFormState[K],
  ) => setState((prev) => ({ ...prev, [key]: value }));

  const toggleSource = (s: Source) =>
    setState((prev) => ({
      ...prev,
      sources: prev.sources.includes(s)
        ? prev.sources.filter((x) => x !== s)
        : [...prev.sources, s],
    }));

  const toggleCategory = (c: CategoryType) =>
    setState((prev) => ({
      ...prev,
      categories: prev.categories.includes(c)
        ? prev.categories.filter((x) => x !== c)
        : [...prev.categories, c],
    }));

  const updateCustomDate = (which: "from" | "to", iso: string) =>
    setState((prev) => {
      if (prev.timeFilter.kind !== "custom") return prev;
      return {
        ...prev,
        timeFilter: { ...prev.timeFilter, [which]: isoToMdy(iso) },
      };
    });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!state.query.trim() || isPending) return;
    onSubmit();
  };

  const timeSelectValue = timeFilterToSelectValue(state.timeFilter);
  const countrySelectValue = state.country || "ANY";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="query">Query</Label>
        <Input
          id="query"
          value={state.query}
          onChange={(e) => update("query", e.target.value)}
          placeholder="react server components"
          required
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Limit</Label>
          <span className="text-sm tabular-nums text-muted-foreground">
            {state.limit}
          </span>
        </div>
        <Slider
          min={1}
          max={20}
          step={1}
          value={[state.limit]}
          onValueChange={(v) =>
            update("limit", Array.isArray(v) ? (v[0] ?? 10) : v)
          }
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Sources</legend>
        <div className="flex flex-wrap gap-4">
          {SOURCES.map(({ value, label }) => (
            <label
              key={value}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <Checkbox
                checked={state.sources.includes(value)}
                onCheckedChange={() => toggleSource(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Categories</legend>
        <div className="flex flex-wrap gap-4">
          {CATEGORIES.map(({ value, label }) => (
            <label
              key={value}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <Checkbox
                checked={state.categories.includes(value)}
                onCheckedChange={() => toggleCategory(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="time-filter">Time filter</Label>
        <Select
          value={timeSelectValue}
          onValueChange={(v) =>
            setState((prev) => ({
              ...prev,
              timeFilter: selectValueToTimeFilter(
                v as TimeSelectValue,
                prev.timeFilter,
              ),
            }))
          }
        >
          <SelectTrigger id="time-filter" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIME_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {state.timeFilter.kind === "custom" && (
          <div className="flex gap-2 pt-1">
            <Input
              type="date"
              value={mdyToIso(state.timeFilter.from)}
              onChange={(e) => updateCustomDate("from", e.target.value)}
              aria-label="From date"
            />
            <Input
              type="date"
              value={mdyToIso(state.timeFilter.to)}
              onChange={(e) => updateCustomDate("to", e.target.value)}
              aria-label="To date"
            />
          </div>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm cursor-pointer">
        <Checkbox
          checked={state.sortByDate}
          onCheckedChange={(c) => update("sortByDate", Boolean(c))}
        />
        Sort by date
      </label>

      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          value={state.location}
          onChange={(e) => update("location", e.target.value)}
          placeholder="San Francisco,California,United States"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="country">Country</Label>
        <Select
          value={countrySelectValue}
          onValueChange={(v) => update("country", v === "ANY" ? "" : String(v))}
        >
          <SelectTrigger id="country" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COUNTRIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.name}
                {c.code !== "ANY" && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {c.code}
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3 border-t pt-4">
        <ToggleRow
          label="Scrape content"
          checked={state.scrape}
          onChange={(v) => update("scrape", v)}
          hint="Include page markdown on each result (slow — Firecrawl scrapes every page)"
        />
        {state.scrape && (
          <label className="ml-6 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              checked={state.rerankUsesScraped}
              onCheckedChange={(c) => update("rerankUsesScraped", Boolean(c))}
            />
            Feed scraped markdown into rerank text
          </label>
        )}
        <ToggleRow
          label="Rerank (Cohere)"
          checked={state.rerank}
          onChange={(v) => update("rerank", v)}
          hint="Side-by-side A/B with Cohere's order. Applies to web and news; images are skipped (no text signal)."
        />
        <ToggleRow
          label="Semantic cache"
          checked={state.cache}
          onChange={(v) => update("cache", v)}
          hint="Match paraphrased queries against prior runs"
        />
      </div>

      <details className="group border-t pt-4 [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer items-center justify-between text-sm font-medium">
          Advanced
          <span className="text-xs text-muted-foreground group-open:hidden">
            Show
          </span>
          <span className="hidden text-xs text-muted-foreground group-open:inline">
            Hide
          </span>
        </summary>
        <div className="space-y-2 pt-3">
          <div className="flex items-center justify-between">
            <Label>Cache similarity threshold</Label>
            <span className="text-sm tabular-nums text-muted-foreground">
              {state.cacheThreshold.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0.7}
            max={1}
            step={0.01}
            value={[state.cacheThreshold]}
            onValueChange={(v) =>
              update("cacheThreshold", Array.isArray(v) ? (v[0] ?? 0.9) : v)
            }
          />
        </div>
      </details>

      <Button
        type="submit"
        className="w-full"
        disabled={isPending || !state.query.trim()}
      >
        {isPending ? (
          <>
            <span className="inline-block size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Running…
          </>
        ) : (
          "Run search"
        )}
      </Button>

      <CacheIndicator />
    </form>
  );
}

type ToggleRowProps = {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
};

function ToggleRow({ label, hint, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
