"use client";

import { useEffect, useState } from "react";
import { Highlight, themes } from "prism-react-renderer";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { toSnippet, type SnippetLanguage } from "@/lib/snippets";
import type { SearchFormState } from "@/lib/types";

const TAB_DEFS: Array<{
  value: SnippetLanguage;
  label: string;
  prismLang: string;
}> = [
  { value: "curl", label: "curl", prismLang: "bash" },
  { value: "js", label: "JavaScript", prismLang: "tsx" },
  { value: "py", label: "Python", prismLang: "python" },
];

export function CodeSnippetPanel({ state }: { state: SearchFormState }) {
  const [tab, setTab] = useState<SnippetLanguage>("curl");
  const activeDef = TAB_DEFS.find((d) => d.value === tab) ?? TAB_DEFS[0];

  return (
    <details
      open
      className="group rounded-lg border bg-card [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium">
        <span>Code snippet</span>
        <span className="text-xs text-muted-foreground group-open:hidden">
          Show
        </span>
        <span className="hidden text-xs text-muted-foreground group-open:inline">
          Hide
        </span>
      </summary>
      <div className="border-t p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as SnippetLanguage)}>
          <TabsList>
            {TAB_DEFS.map((def) => (
              <TabsTrigger key={def.value} value={def.value}>
                {def.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={tab} className="mt-3">
            <SnippetBlock
              code={toSnippet(activeDef.value, state)}
              language={activeDef.prismLang}
            />
          </TabsContent>
        </Tabs>
      </div>
    </details>
  );
}

function SnippetBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onCopy}
        className="absolute right-2 top-2 z-10 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
        aria-label="Copy snippet to clipboard"
      >
        {copied ? "Copied!" : "Copy"}
      </button>
      <Highlight code={code} language={language} theme={themes.github}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={`${className} overflow-x-auto rounded-md p-3 pr-16 text-xs leading-relaxed`}
            style={style}
          >
            {tokens.map((line, i) => {
              const { key: _lineKey, ...lineProps } = getLineProps({ line });
              return (
                <div key={i} {...lineProps}>
                  {line.map((token, j) => {
                    const { key: _tokenKey, ...tokenProps } = getTokenProps({
                      token,
                    });
                    return <span key={j} {...tokenProps} />;
                  })}
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
