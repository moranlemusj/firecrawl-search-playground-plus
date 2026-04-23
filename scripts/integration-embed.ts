import { embedAction } from "../app/actions/embed";
import { cosine } from "../lib/cache/similarity";

async function main() {
  const queries = [
    "best coffee shops in NYC",
    "top cafes in New York City",
    "how to deploy a Next.js app to Vercel",
  ];

  const embeddings: number[][] = [];
  for (const q of queries) {
    const out = await embedAction(q);
    if (!out.ok) {
      console.error("FAIL:", q, "->", out.error);
      process.exit(1);
    }
    embeddings.push(out.data);
    console.log(`OK: embedded "${q}" into a ${out.data.length}-dim vector`);
  }

  const sim01 = cosine(embeddings[0], embeddings[1]);
  const sim02 = cosine(embeddings[0], embeddings[2]);

  console.log(`\nsim("coffee NYC", "cafes NYC")  = ${sim01.toFixed(4)}`);
  console.log(`sim("coffee NYC", "Next.js Vercel") = ${sim02.toFixed(4)}`);

  if (sim01 <= sim02) {
    console.error(
      "FAIL: paraphrased queries should be more similar than unrelated queries",
    );
    process.exit(1);
  }

  if (sim01 < 0.8) {
    console.error(
      `FAIL: paraphrased similarity ${sim01.toFixed(3)} is below the 0.8 sanity floor`,
    );
    process.exit(1);
  }

  console.log(
    "\nOK: paraphrased similarity exceeds unrelated, and meets the 0.8 floor",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
