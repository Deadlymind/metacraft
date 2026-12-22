"use client";

import { plural, t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { escapeAttr, escapeText } from "@/lib/meta/escape";
import { exampleProject } from "@/lib/meta/presets";
import { useMemo, useState } from "react";
import { ArrowLeft, CircleAlert, CircleCheck, CircleX, FileInput, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { importHtml, type CheckStatus } from "@/lib/meta/parse";
import type { Project } from "@/lib/meta/types";
import { cn } from "@/lib/utils";

/** A realistic head with a few deliberate problems, so the audit has something to find. */
function sampleHtml(localized: boolean) {
  const text = (key: string) => localized ? t(key) : key;
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Northlight Coffee Roasters</title>
  <title>${escapeText(text("Home"))}</title>
  <meta name="description" content="${escapeAttr(text("Small-batch coffee, roasted in Leeds."))}">
  <meta name="description" content="${escapeAttr(text("Northlight roasts small batches of speciality coffee in Leeds and ships them across the UK within 48 hours. Subscriptions, single origins and gear."))}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="/">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeAttr(text('Northlight Coffee Roasters & Co. — "Small batches", big flavour'))}">
  <meta property="og:site_name" content="Northlight">
  <meta property="og:image" content="/images/share.jpg">
  <meta name="twitter:site" content="@northlightcoffee">
  <link rel="icon" href="/favicon.ico">
  <script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "Organization", "name": "Northlight Coffee Roasters", "url": "https://www.example.com/", "logo": "https://www.example.com/logo.png" }
  </script>
</head>
<body></body>
</html>`;
}

const statusIcon: Record<CheckStatus, typeof CircleCheck> = { pass: CircleCheck, warn: CircleAlert, fail: CircleX };
const statusColor: Record<CheckStatus, string> = { pass: "text-ok", warn: "text-warn", fail: "text-destructive" };
const statusWord: Record<CheckStatus, string> = { pass: "Passed", warn: "Warning", fail: "Failed" };

function ScoreDial({ score }: { score: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = score >= 85 ? "var(--ok)" : score >= 60 ? "var(--warn)" : "var(--destructive)";
  const word = score >= 85 ? "Healthy" : score >= 60 ? "Needs work" : "Poor";
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="size-20 shrink-0" role="img" data-user-content="" aria-label={t("Audit score {score} out of 100", { score })}>
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * c} ${c}`}
          transform="rotate(-90 40 40)"
        />
        <text x="40" y="46" textAnchor="middle" className="fill-foreground font-heading text-[22px] font-bold">
          {score}
        </text>
      </svg>
      <div>
        <div className="font-heading text-lg font-semibold" data-testid="audit-verdict">
          {word}
        </div>
        <div className="text-xs text-muted-foreground">Score out of 100, weighted by how much each tag matters.</div>
      </div>
    </div>
  );
}

export function ImportDialog({
  open,
  onOpenChange,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (project: Project, score: number) => void;
}) {
  const lang = useLocale();
  // A null source follows the built-in example until the user edits any part of it.
  const [source, setHtml] = useState<string | null>("");
  const [audited, setAudited] = useState(false);
  const html = source ?? sampleHtml(true);
  const result = useMemo(() => audited && lang ? importHtml(html) : null, [audited, html, lang]);

  const groups: { status: CheckStatus; title: string }[] = [
    { status: "fail", title: "Missing or broken" },
    { status: "warn", title: "Worth a look" },
    { status: "pass", title: "Passed" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b p-4">
          <DialogTitle>Import and audit existing HTML</DialogTitle>
          <DialogDescription>
            Paste a whole page or just its head. The tags are read in your browser, without running any scripts or loading anything from the page.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <>
            <div className="scroll-thin flex-1 space-y-6 overflow-y-auto p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <ScoreDial score={result.score} />
                <div className="tabular text-end text-xs text-muted-foreground">
                  <div translate="no">{plural(result.tagCount, "{count} tag read", "{count} tags read")}</div>
                  <div translate="no">
                    {t("{missing} missing or broken · {duplicates} duplicated", { missing: result.missing.length, duplicates: result.duplicates.length })}
                  </div>
                </div>
              </div>

              {result.duplicates.length > 0 ? (
                <section aria-labelledby="audit-dupes" className="space-y-2">
                  <h3 id="audit-dupes" className="text-sm font-semibold">
                    Duplicated tags
                  </h3>
                  <ul className="space-y-2">
                    {result.duplicates.map((d) => (
                      <li key={d.label} className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
                        <div dir="ltr" translate="no" className="font-mono text-[13px] font-medium">
                          {d.label} <span className="text-destructive">×{d.count}</span>
                        </div>
                        {d.values.length > 0 ? (
                          <ol className="mt-1.5 list-decimal space-y-0.5 ps-5 text-xs text-muted-foreground">
                            {d.values.map((v, i) => (
                              <li key={i} translate={v ? "no" : undefined} dir="auto" className="break-words">
                                {v || <em>empty</em>}
                              </li>
                            ))}
                          </ol>
                        ) : null}
                        <p className="mt-1.5 text-xs text-muted-foreground">Keep one. Search engines and link previews each pick their own, usually the first.</p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {groups.map((g) => {
                const items = result.checks.filter((c) => c.status === g.status && !(c.id === "duplicates" && c.status === "fail"));
                if (items.length === 0) return null;
                const Icon = statusIcon[g.status];
                return (
                  <section key={g.status} aria-labelledby={`audit-${g.status}`} className="space-y-2">
                    <h3 id={`audit-${g.status}`} className="text-sm font-semibold">
                      {g.title} <span className="tabular font-normal text-muted-foreground">({items.length})</span>
                    </h3>
                    <ul className="divide-y rounded-lg border">
                      {items.map((c) => (
                        <li key={c.id} className="flex gap-2.5 px-3 py-2 text-sm" data-check={c.id} data-status={c.status}>
                          <Icon className={cn("mt-0.5 size-4 shrink-0", statusColor[c.status])} aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="font-medium">
                              <span className="sr-only">{statusWord[c.status]}: </span>
                              <span translate="no">{c.label}</span>
                            </div>
                            <div translate="no" className="text-xs break-words text-muted-foreground">{c.detail}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}

              {result.notes.length > 0 ? (
                <section aria-labelledby="audit-notes" className="space-y-1.5">
                  <h3 id="audit-notes" className="text-sm font-semibold">
                    Notes
                  </h3>
                  <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
                    {result.notes.map((n) => (
                      <li translate="no" key={n}>{n}</li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t p-4">
              <Button type="button" variant="ghost" onClick={() => setAudited(false)}>
                <ArrowLeft /> Edit the HTML
              </Button>
              <Button
                type="button"
                className="bg-brand text-brand-foreground hover:bg-brand/90"
                onClick={() => {
                  const project = source === null ? exampleProject(importHtml(sampleHtml(false)).project) : result.project;
                  onApply(project, result.score);
                  setAudited(false);
                  setHtml("");
                  onOpenChange(false);
                }}
              >
                <FileInput /> Load these tags into the form
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="import-html">HTML</Label>
                <button type="button" onClick={() => setHtml(null)} className="text-xs font-medium text-brand underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none">
                  Use a sample with mistakes
                </button>
              </div>
              <Textarea
                id="import-html"
                dir="ltr"
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                placeholder={'<head>\n  <title>…</title>\n  <meta name="description" content="…">\n</head>'}
                spellCheck={false}
                maxLength={2_000_000}
                className="h-[46dvh] min-h-40 resize-none font-mono text-[12.5px] leading-relaxed [field-sizing:fixed]"
              />
              <p className="text-xs text-muted-foreground">Tip: open the page, view its source, and copy everything. Extra body content is ignored.</p>
            </div>
            <div className="flex justify-end gap-2 border-t p-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="button" disabled={!html.trim()} onClick={() => setAudited(true)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                <ScanSearch /> Audit the tags
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
