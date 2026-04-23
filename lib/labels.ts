import type { CategoryType, Source, TimePreset } from "./types";

export const TIME_PRESET_LABELS: Record<TimePreset, string> = {
  h: "Past hour",
  d: "Past 24h",
  w: "Past week",
  m: "Past month",
  y: "Past year",
};

export const TIME_PRESET_ORDER: TimePreset[] = ["h", "d", "w", "m", "y"];

export const SOURCE_LABELS: Record<Source, string> = {
  web: "Web",
  news: "News",
  images: "Images",
};

export const SOURCE_ORDER: Source[] = ["web", "news", "images"];

export const CATEGORY_LABELS: Record<CategoryType, string> = {
  github: "GitHub",
  research: "Research",
  pdf: "PDF",
};

export const CATEGORY_ORDER: CategoryType[] = ["github", "research", "pdf"];
