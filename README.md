# firecrawl-search-relevance-lab

A community companion to Firecrawl's [/search playground](https://firecrawl.dev/playground?endpoint=search) focused on **judging relevance**, not just firing requests. Run a query, compare Firecrawl's default ranking against a Cohere rerank side by side, and hit cached results for paraphrased follow-ups — all in one page.

> **Not the official Firecrawl playground.** The official one lives at [firecrawl.dev/playground](https://firecrawl.dev/playground?endpoint=search) and is the canonical place to configure the API. This app exists to probe result quality: scores, reranked orderings, and a semantic cache that the stock playground reasonably doesn't ship.

## What's in it

- **Search form** with every `/v2/search` parameter (query, sources, categories, time filter, location, country, limit, scrape).
- **Per-source result list** — stacked Web / News / Images sections with appropriate layouts.
- **Rerank A/B view** — Firecrawl's default order on the left, Cohere `rerank-v3.5` on the right. Matching results share a color-coded position badge so you can eyeball movement, and a summary bar shows `X moved up · Y moved down · avg delta`. Applies to web and news; images are skipped (no text signal).
- **Semantic query cache** — on submit, the query is embedded with Cohere `embed-v4.0` and compared against prior queries by cosine similarity. Paraphrased follow-ups hit the cache without a fresh Firecrawl call. Alias entries keep storage small — only the canonical entry holds the full results; aliases are ~12KB of embedding each. Cap 50, LRU, eviction on `QuotaExceededError`.
- **Live code snippets** — a footer panel with `curl` / `firecrawl-js` / `firecrawl-py` tabs that update as you tweak the form, plus copy-to-clipboard.
- **Filter chips** — every non-default option you have on shows as a clickable pill in the results header; click the × to clear it.

## Prerequisites

- Node 20+
- pnpm (`corepack enable && corepack prepare pnpm@latest --activate`)
- A [Firecrawl API key](https://www.firecrawl.dev/app/api-keys)
- A [Cohere API key](https://dashboard.cohere.com/api-keys)

## Setup

```bash
pnpm install
cp .env.example .env.local
# then open .env.local and paste your keys:
#   FIRECRAWL_API_KEY=fc-...
#   COHERE_API_KEY=...
```

Both keys are **server-only**. The browser only ever talks to this app's Next.js Server Actions — neither key is exposed client-side.

## Run

```bash
pnpm dev
```

Opens on [http://localhost:3000](http://localhost:3000). `Ctrl+C` to stop.

## Scripts

```bash
pnpm dev                        # Next.js dev server (Turbopack)
pnpm build                      # production build
pnpm start                      # run the production build
pnpm lint                       # eslint
pnpm typecheck                  # tsc --noEmit
pnpm test                       # vitest unit tests (89 tests)
pnpm test:watch                 # vitest in watch mode
pnpm test:integration           # real Firecrawl /v2/search smoke
pnpm test:integration:rerank    # real Cohere rerank-v3.5 smoke
pnpm test:integration:embed     # real Cohere embed-v4.0 smoke
```

The three integration scripts each make a single live API call using the keys from `.env.local`.

## Deploy to Vercel

Push this repo to GitHub, then:

1. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
2. In **Environment Variables**, add:
   - `FIRECRAWL_API_KEY` (fc-…)
   - `COHERE_API_KEY`
3. Leave the framework preset as **Next.js**. Deploy.

No build command or output directory overrides needed — the defaults pick up `pnpm build` automatically.

## Architecture

- **Framework**: Next.js 16 (App Router, Server Actions, RSC shell for the page, client component for the interactive playground).
- **Styling**: Tailwind CSS v4 + shadcn/ui primitives on top of `@base-ui/react`.
- **Data fetching**: `fetch` directly against `api.firecrawl.dev` and `api.cohere.com` from Server Actions. Raw HTTP instead of the SDKs so the `country` field (not in the Firecrawl SDK) works and so the request body displayed in the debug/snippet views is byte-for-byte what hits the wire.
- **Cache**: `localStorage` with `useSyncExternalStore` binding so the "Cache: N queries" widget updates without explicit signal plumbing.
- **Tests**: vitest for pure-function coverage (snippets, cache store, cosine, chips, form helpers), plus three `tsx`-driven scripts that hit the real APIs.

## Non-goals

- No database, no auth, no user accounts. Each visitor has their own `localStorage` cache.
- Only `/v2/search`. No `/scrape`, `/map`, or `/crawl`.
- Cohere only — the rerank and embed adapters live behind a single-call shape, so swapping Voyage or a local cross-encoder is a file-level change, but only one is shipped.

## License

MIT. Use it, fork it, port the bits you like upstream into `apps/playground` if the Firecrawl team wants them.
