export function CommunityBanner() {
  return (
    <div className="border-b bg-muted/40 text-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-2 text-muted-foreground">
        <span>
          Community demo — not the official Firecrawl playground.
        </span>
        <span className="flex items-center gap-3">
          <a
            href="https://github.com/firecrawl/firecrawl"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            Firecrawl on GitHub
          </a>
          <span aria-hidden className="text-muted-foreground/40">
            ·
          </span>
          <a
            href="https://firecrawl.dev/playground?endpoint=search"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            Official playground
          </a>
        </span>
      </div>
    </div>
  );
}
