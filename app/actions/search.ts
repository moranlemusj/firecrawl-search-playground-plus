"use server";

import { searchFirecrawl } from "@/lib/firecrawl";
import type { ActionResult, SearchActionData, SearchFormState } from "@/lib/types";

export async function searchAction(
  state: SearchFormState,
): Promise<ActionResult<SearchActionData>> {
  return searchFirecrawl(state);
}
