import { rerank } from "../lib/rerank/cohere";

const QUERY = "best practices for rate limiting apis";
const DOCS = [
  "How to deploy a static site to Vercel.",
  "Common API rate limiting strategies: token bucket, sliding window, leaky bucket.",
  "Reactive programming patterns in modern JavaScript frameworks.",
  "Building a robust HTTP rate limiter in Go using Redis.",
  "Tutorial: getting started with Tailwind CSS.",
];

async function main() {
  const out = await rerank(QUERY, DOCS);
  if (!out.ok) {
    console.error("FAIL:", out.error);
    process.exit(1);
  }

  if (out.data.length !== DOCS.length) {
    console.error(
      `FAIL: expected ${DOCS.length} reranked items, got ${out.data.length}`,
    );
    process.exit(1);
  }

  for (let i = 1; i < out.data.length; i++) {
    if (out.data[i].relevanceScore > out.data[i - 1].relevanceScore) {
      console.error("FAIL: results not sorted descending by score");
      process.exit(1);
    }
  }

  const top = out.data[0];
  const topDoc = DOCS[top.index];
  if (!topDoc.toLowerCase().includes("rate limit")) {
    console.error(
      `FAIL: top-ranked doc doesn't look rate-limit-related: "${topDoc}"`,
    );
    process.exit(1);
  }

  console.log("OK: Cohere rerank-v3.5 returned a valid descending ranking");
  out.data.forEach((r, i) => {
    console.log(`  [${i + 1}] score=${r.relevanceScore.toFixed(3)} (orig idx ${r.index}) — ${DOCS[r.index]}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
