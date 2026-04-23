import type {
  CategoryType,
  SearchFormState,
  Source,
  TimeFilter,
} from "../types";

export type SearchFilters = {
  limit: number;
  sources: Source[];
  categories: CategoryType[];
  timeFilter: TimeFilter;
  sortByDate: boolean;
  location: string;
  country: string;
  scrape: boolean;
  rerankUsesScraped: boolean;
};

export function extractFilters(state: SearchFormState): SearchFilters {
  return {
    limit: state.limit,
    sources: state.sources,
    categories: state.categories,
    timeFilter: state.timeFilter,
    sortByDate: state.sortByDate,
    location: state.location,
    country: state.country,
    scrape: state.scrape,
    rerankUsesScraped: state.rerankUsesScraped,
  };
}

export function filtersEqual(a: SearchFilters, b: SearchFilters): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
