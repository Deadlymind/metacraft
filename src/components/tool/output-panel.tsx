"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { copyText, downloadText } from "@/lib/meta/download";
import { renderHead, renderJsonLd, renderNextMetadata, renderRobotsTxt, renderSitemapXml } from "@/lib/meta/generate";
import type { Project } from "@/lib/meta/types";

interface Output {
  id: string;
  label: string;
  filename: string;
  mime: string;
  code: string;
  note: string;
  empty?: string;
}

export function OutputPanel({ project, today }: { project: Project; today: string }) {
  const [active, setActive] = useState("html");
  const [copied, setCopied] = useState<string | null>(null);

  const outputs = useMemo<Output[]>(
    () => [
      { id: "html", label: "HTML", filename: "head.html", mime: "text/html", code: renderHead(project), note: "Paste inside the <head> of the page." },
      { id: "next", label: "Next.js", filename: "metadata.ts", mime: "text/plain", code: renderNextMetadata(project), note: "For a layout.tsx or page.tsx in the App Router." },
      {
        id: "jsonld",
        label: "JSON-LD",
        filename: "structured-data.html",
        mime: "text/html",
        code: renderJsonLd(project),
        note: "One script element per type. Place them in the head or the body.",
        empty: "No structured data yet. Switch a type on in the Schema tab.",
      },
      { id: "robots", label: "robots.txt", filename: "robots.txt", mime: "text/plain", code: renderRobotsTxt(project), note: "Save as /robots.txt at the root of the domain." },
      { id: "sitemap", label: "sitemap.xml", filename: "sitemap.xml", mime: "application/xml", code: renderSitemapXml(project, today), note: "Save as /sitemap.xml, or wherever the Sitemap line points." },
    ],
    [project, today],
  );

  const copy = async (o: Output) => {
    if (await copyText(o.code)) {
      setCopied(o.id);
      toast.success(`${o.label} copied to the clipboard.`);
      window.setTimeout(() => setCopied((c) => (c === o.id ? null : c)), 1600);
    } else {
      toast.error("Copying was blocked by the browser. Select the code and copy it by hand.");
    }
  };

  return (
    <Tabs value={active} onValueChange={setActive} className="gap-3">
      <div className="scroll-thin -mx-1 overflow-x-auto px-1">
        <TabsList aria-label="Output format">
          {outputs.map((o) => (
            <TabsTrigger key={o.id} value={o.id} className="px-2.5">
              {o.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {outputs.map((o) => (
        <TabsContent key={o.id} value={o.id} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{o.note}</p>
            <div className="flex gap-1.5">
              <Button type="button" variant="outline" size="sm" disabled={!o.code} onClick={() => copy(o)}>
                {copied === o.id ? <Check /> : <Copy />} Copy
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!o.code}
                onClick={() => {
                  downloadText(o.filename, o.code, o.mime);
                  toast.success(`Saved ${o.filename}.`);
                }}
              >
                <Download /> Download
              </Button>
            </div>
          </div>
          {o.code ? (
            <pre
              tabIndex={0}
              aria-label={`${o.label} output`}
              data-output={o.id}
              className="scroll-thin max-h-[560px] overflow-auto rounded-lg border bg-muted/40 p-3.5 font-mono text-[12.5px] leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <code>{o.code}</code>
            </pre>
          ) : (
            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{o.empty}</div>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
