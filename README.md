# firecrawl-search-relevance-lab

A community companion to Firecrawl's `/search` playground focused on **judging relevance**: per-result scores, a side-by-side Cohere rerank A/B view, and a semantic query cache.

## Prerequisites

- Node 20+
- pnpm (`corepack enable && corepack prepare pnpm@latest --activate`)

## Setup

```bash
pnpm install
cp .env.example .env.local
# then edit .env.local and paste your keys:
#   FIRECRAWL_API_KEY=fc-...
#   COHERE_API_KEY=...
```

## Run

```bash
pnpm dev
```

Opens on [http://localhost:3000](http://localhost:3000). `Ctrl+C` in the terminal stops it.

Other scripts:

```bash
pnpm build     # production build
pnpm start     # run the production build
pnpm lint      # eslint
```
