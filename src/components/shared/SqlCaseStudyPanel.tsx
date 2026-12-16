import { Check, Copy, Database, Sparkles } from "lucide-react";
import { Highlight, themes } from "prism-react-renderer";
import { useMemo, useState } from "react";
import type { SqlCaseStudy } from "../../types/portfolio";

interface SqlCaseStudyPanelProps {
  study: SqlCaseStudy;
  activeFilters: Record<string, string>;
}

export function SqlCaseStudyPanel({ study, activeFilters }: SqlCaseStudyPanelProps) {
  const [copied, setCopied] = useState(false);

  const { renderedSql, changedLineNumbers } = useMemo(() => {
    const lines = study.sqlTemplate.split("\n");
    const changed = new Set<number>();

    const resolvedLines = lines.map((line, index) => {
      let lineChanged = false;
      const replaced = line.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
        const defaultVal = study.defaultParams[key] ?? "ALL";
        const activeVal = activeFilters[key] ?? defaultVal;
        if (activeVal !== defaultVal) {
          lineChanged = true;
        }
        return activeVal;
      });
      if (lineChanged) {
        changed.add(index + 1);
      }
      return replaced;
    });

    return {
      renderedSql: resolvedLines.join("\n"),
      changedLineNumbers: changed,
    };
  }, [study.sqlTemplate, study.defaultParams, activeFilters]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(renderedSql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200/80 bg-stone-50/70 px-5 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700">
              <Database className="h-3 w-3 text-stone-500" aria-hidden="true" />
              {study.dialect}
            </span>
            <span className="text-[11px] font-medium text-stone-500">{study.grainNote}</span>
            {changedLineNumbers.size > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200/80">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Live WHERE synced ({changedLineNumbers.size} line
                {changedLineNumbers.size > 1 ? "s" : ""})
              </span>
            ) : null}
          </div>
          <h3 className="text-base font-semibold tracking-tight text-zinc-900">{study.title}</h3>
          <p className="text-xs text-stone-600">{study.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${study.title} SQL`}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-2xs transition-colors hover:bg-stone-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Copied SQL
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
              Copy SQL
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto bg-[#16181D] p-4 text-[12.5px] leading-relaxed font-mono-code">
        <Highlight theme={themes.nightOwl} code={renderedSql.trim()} language="sql">
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre className="m-0 bg-transparent p-0">
              {tokens.map((line, i) => {
                const lineNum = i + 1;
                const isDynamic = changedLineNumbers.has(lineNum);
                const lineProps = getLineProps({ line });
                return (
                  <div
                    key={lineNum}
                    {...lineProps}
                    className={`flex px-2 -mx-2 rounded-xs ${
                      isDynamic
                        ? "bg-amber-400/15 border-l-2 border-amber-400"
                        : "border-l-2 border-transparent"
                    }`}
                  >
                    <span className="mr-4 inline-block w-7 shrink-0 select-none text-right text-xs text-zinc-500 tabular-nums">
                      {lineNum}
                    </span>
                    <span className="whitespace-pre">
                      {line.map((token, tokenIdx) => (
                        <span
                          key={`${lineNum}-${tokenIdx}-${token.content}`}
                          {...getTokenProps({ token })}
                        />
                      ))}
                    </span>
                  </div>
                );
              })}
            </pre>
          )}
        </Highlight>
      </div>

      <div className="border-t border-stone-200/80 bg-stone-50/50 px-5 py-3.5">
        <p className="text-xs leading-relaxed text-stone-700">
          <span className="font-semibold text-zinc-900">Executive Takeaway: </span>
          {study.businessTakeaway}
        </p>
      </div>
    </article>
  );
}
