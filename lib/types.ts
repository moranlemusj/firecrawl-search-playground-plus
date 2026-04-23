export type Source = "web" | "news" | "images";
export type CategoryType = "github" | "research" | "pdf";

export type TimePreset = "h" | "d" | "w" | "m" | "y";

export type TimeSelectValue = "any" | TimePreset | "custom";

export type TimeFilter =
  | { kind: "any" }
  | { kind: "preset"; value: TimePreset }
  | { kind: "custom"; from: string; to: string };

export type SearchFormState = {
  query: string;
  limit: number;
  sources: Source[];
  categories: CategoryType[];
  timeFilter: TimeFilter;
  sortByDate: boolean;
  location: string;
  country: string;
  scrape: boolean;
  rerankUsesScraped: boolean;
  rerank: boolean;
  cache: boolean;
  cacheThreshold: number;
};

export const defaultFormState = (): SearchFormState => ({
  query: "",
  limit: 10,
  sources: ["web"],
  categories: [],
  timeFilter: { kind: "any" },
  sortByDate: false,
  location: "",
  country: "",
  scrape: false,
  rerankUsesScraped: true,
  rerank: true,
  cache: true,
  cacheThreshold: 0.8,
});

export type ScrapeOptions = {
  formats: string[];
  onlyMainContent: boolean;
};

export type SearchRequestBody = {
  query: string;
  limit: number;
  sources?: Source[];
  categories?: Array<{ type: CategoryType }>;
  tbs?: string;
  location?: string;
  country?: string;
  scrapeOptions?: ScrapeOptions;
};

export type WebResult = {
  url: string;
  title?: string;
  description?: string;
  position?: number;
  category?: string;
  markdown?: string;
  html?: string;
};

export type NewsResult = {
  url?: string;
  title?: string;
  snippet?: string;
  date?: string;
  imageUrl?: string;
  position?: number;
  category?: string;
};

export type ImageResult = {
  url?: string;
  title?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  position?: number;
};

export type FirecrawlSearchResponse = {
  success: boolean;
  data: {
    web?: WebResult[];
    news?: NewsResult[];
    images?: ImageResult[];
  };
  creditsUsed?: number;
  id?: string;
};

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type SearchActionData = {
  results: FirecrawlSearchResponse["data"];
  timingMs: number;
  rawRequestBody: SearchRequestBody;
  creditsUsed?: number;
};
