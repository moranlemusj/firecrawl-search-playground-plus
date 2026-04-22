import { buildRawBody } from "./firecrawl";
import type { SearchFormState } from "./types";

function indentJson(value: unknown, indent = 2): string {
  return JSON.stringify(value, null, indent);
}

export function toCurl(state: SearchFormState): string {
  const body = buildRawBody(state);
  const json = indentJson(body).replace(/'/g, `'\\''`);
  return [
    `curl -X POST https://api.firecrawl.dev/v2/search \\`,
    `  -H "Authorization: Bearer $FIRECRAWL_API_KEY" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '${json}'`,
  ].join("\n");
}

export function toJs(state: SearchFormState): string {
  const body = buildRawBody(state);
  const { query, ...rest } = body;
  const optionsJson = indentJson(rest);
  return [
    `import Firecrawl from "@mendable/firecrawl-js";`,
    ``,
    `const app = new Firecrawl({ apiKey: process.env.FIRECRAWL_API_KEY });`,
    ``,
    `const results = await app.search(${JSON.stringify(query)}, ${optionsJson});`,
    `console.log(results);`,
  ].join("\n");
}

export function toPy(state: SearchFormState): string {
  const body = buildRawBody(state);
  const { query, ...rest } = body;
  const kwargs = toPyKwargs(rest as Record<string, unknown>);
  const leading = `query=${JSON.stringify(query)}`;
  const args = kwargs ? `${leading}, ${kwargs}` : leading;
  return [
    `from firecrawl import Firecrawl`,
    `import os`,
    ``,
    `app = Firecrawl(api_key=os.environ["FIRECRAWL_API_KEY"])`,
    ``,
    `results = app.search(${args})`,
    `print(results)`,
  ].join("\n");
}

function toPyKwargs(obj: Record<string, unknown>): string {
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
  return entries.map(([k, v]) => `${k}=${toPyLiteral(v)}`).join(", ");
}

function toPyLiteral(value: unknown): string {
  if (value === null) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map(toPyLiteral).join(", ")}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}: ${toPyLiteral(v)}`).join(", ")}}`;
  }
  return "None";
}

export type SnippetLanguage = "curl" | "js" | "py";

export function toSnippet(lang: SnippetLanguage, state: SearchFormState): string {
  if (lang === "curl") return toCurl(state);
  if (lang === "js") return toJs(state);
  return toPy(state);
}
