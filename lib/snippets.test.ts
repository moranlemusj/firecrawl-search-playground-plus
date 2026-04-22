import { describe, expect, test } from "vitest";
import { buildRawBody, buildTbs } from "./firecrawl";
import { toCurl, toJs, toPy } from "./snippets";
import { defaultFormState, type SearchFormState } from "./types";

const base = (overrides: Partial<SearchFormState> = {}): SearchFormState => ({
  ...defaultFormState(),
  query: "firecrawl",
  limit: 5,
  ...overrides,
});

describe("buildTbs", () => {
  test("returns undefined for any + no sort", () => {
    expect(buildTbs({ kind: "any" }, false)).toBeUndefined();
  });
  test("preset only", () => {
    expect(buildTbs({ kind: "preset", value: "w" }, false)).toBe("qdr:w");
  });
  test("sort-by-date only", () => {
    expect(buildTbs({ kind: "any" }, true)).toBe("sbd:1");
  });
  test("sort-by-date + preset combined", () => {
    expect(buildTbs({ kind: "preset", value: "w" }, true)).toBe("sbd:1,qdr:w");
  });
  test("custom range", () => {
    expect(
      buildTbs({ kind: "custom", from: "01/01/2024", to: "12/31/2024" }, false),
    ).toBe("cdr:1,cd_min:01/01/2024,cd_max:12/31/2024");
  });
});

describe("buildRawBody", () => {
  test("minimum body omits optional fields", () => {
    const body = buildRawBody(base());
    expect(body).toEqual({ query: "firecrawl", limit: 5 });
  });

  test("sources are omitted when default ['web'] but emitted otherwise", () => {
    expect(buildRawBody(base({ sources: ["web"] })).sources).toBeUndefined();
    expect(buildRawBody(base({ sources: ["web", "news"] })).sources).toEqual([
      "web",
      "news",
    ]);
  });

  test("categories emitted as {type} objects", () => {
    expect(buildRawBody(base({ categories: ["github", "pdf"] })).categories).toEqual([
      { type: "github" },
      { type: "pdf" },
    ]);
  });

  test("scrape toggle injects scrapeOptions", () => {
    expect(buildRawBody(base({ scrape: true })).scrapeOptions).toEqual({
      formats: ["markdown"],
      onlyMainContent: true,
    });
  });

  test("location and country trimmed + included", () => {
    expect(
      buildRawBody(base({ location: "  Paris,France  ", country: " FR " })),
    ).toMatchObject({ location: "Paris,France", country: "FR" });
  });

  test("empty location/country not included", () => {
    const body = buildRawBody(base({ location: "   ", country: "" }));
    expect(body.location).toBeUndefined();
    expect(body.country).toBeUndefined();
  });
});

describe("toCurl", () => {
  test("includes POST, endpoint, auth header, and JSON body", () => {
    const curl = toCurl(base());
    expect(curl).toContain("curl -X POST https://api.firecrawl.dev/v2/search");
    expect(curl).toContain(`Authorization: Bearer $FIRECRAWL_API_KEY`);
    expect(curl).toContain(`"query": "firecrawl"`);
    expect(curl).toContain(`"limit": 5`);
  });

  test("single-quote-safe when body contains a quote", () => {
    const curl = toCurl(base({ query: "don't" }));
    expect(curl).toContain(`'\\''`);
    expect(curl).not.toMatch(/'don't'/);
  });
});

describe("toJs", () => {
  test("imports SDK, constructs client, calls search with query + options", () => {
    const js = toJs(base({ sources: ["web", "news"] }));
    expect(js).toContain(`import Firecrawl from "@mendable/firecrawl-js"`);
    expect(js).toContain(`new Firecrawl({ apiKey: process.env.FIRECRAWL_API_KEY })`);
    expect(js).toContain(`app.search("firecrawl",`);
    expect(js).toContain(`"limit": 5`);
    expect(js).toContain(`"sources": [`);
  });
});

describe("toPy", () => {
  test("imports Firecrawl, constructs client, calls search with kwargs", () => {
    const py = toPy(base({ sources: ["web", "news"], scrape: true }));
    expect(py).toContain(`from firecrawl import Firecrawl`);
    expect(py).toContain(`Firecrawl(api_key=os.environ["FIRECRAWL_API_KEY"])`);
    expect(py).toContain(`app.search(query="firecrawl"`);
    expect(py).toContain(`limit=5`);
    expect(py).toContain(`sources=["web", "news"]`);
    expect(py).toContain(`scrapeOptions={"formats": ["markdown"], "onlyMainContent": True}`);
  });

  test("Python booleans are capitalized", () => {
    const py = toPy(base({ scrape: true }));
    expect(py).toMatch(/True/);
    expect(py).not.toMatch(/: true/);
  });
});
