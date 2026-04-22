import { searchFirecrawl } from "../lib/firecrawl";
import { defaultFormState } from "../lib/types";

async function main() {
  const state = { ...defaultFormState(), query: "firecrawl", limit: 5 };
  const result = await searchFirecrawl(state);

  if (!result.ok) {
    console.error("FAIL:", result.error);
    process.exit(1);
  }

  const { results, timingMs, creditsUsed } = result.data;
  const webCount = results.web?.length ?? 0;

  console.log(
    `OK: ${webCount} web result(s) in ${timingMs}ms (credits used: ${creditsUsed ?? "?"})`,
  );
  for (const r of results.web ?? []) {
    console.log(`  - [${r.position ?? "?"}] ${r.title ?? "(no title)"} — ${r.url}`);
  }

  if (webCount === 0) {
    console.error("FAIL: expected at least one web result for query 'firecrawl'");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
