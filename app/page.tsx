import { TempSearchButton } from "@/components/temp-search-button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-2xl font-semibold">Firecrawl Search Relevance Lab</h1>
      <p className="text-sm text-zinc-500 max-w-md text-center">
        Phase 2 scaffolding — click the button below and check the browser
        console for real Firecrawl search results.
      </p>
      <TempSearchButton />
    </main>
  );
}
