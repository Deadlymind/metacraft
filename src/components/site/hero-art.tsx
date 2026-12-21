"use client";

import { t } from "@/i18n";
import { limits, titleReport } from "@/lib/meta/measure";
import { useLocale } from "@/use-locale";

export function HeroArt() {
  const lang = useLocale();
  const title = t("Tallybook: Shared Expense Tracking for Small Teams");
  const width = lang === "en" ? 471 : titleReport(title).px;
  const fits = width <= limits.title.px;
  return (
    <div className="relative mx-auto w-full max-w-[540px]" aria-hidden="true" translate="no">
      <div className="rounded-xl border bg-card shadow-xl shadow-brand/10">
        <div className="flex items-center gap-1.5 border-b px-3.5 py-2.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="ml-2 font-mono text-[11px] text-muted-foreground">head.html</span>
        </div>
        <pre dir="ltr" className="overflow-hidden p-4 font-mono text-[11.5px] leading-[1.75] text-muted-foreground sm:text-[12.5px]">
          <span className="text-brand">&lt;title&gt;</span>
          <span className="text-foreground">{t("Tallybook: Shared Expense Tracking")}</span>
          <span className="text-brand">&lt;/title&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> name=<span className="text-foreground">&quot;description&quot;</span> content=<span className="text-foreground">&quot;{t("Snap a receipt…")}&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;link</span> rel=<span className="text-foreground">&quot;canonical&quot;</span> href=<span className="text-foreground">&quot;https://www.example.com/&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> property=<span className="text-foreground">&quot;og:image&quot;</span> content=<span className="text-foreground">&quot;…/og.png&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> name=<span className="text-foreground">&quot;twitter:card&quot;</span> content=<span className="text-foreground">&quot;summary_large_image&quot;</span>
          <span className="text-brand">&gt;</span>
        </pre>
      </div>
      <div className="relative -mt-6 ml-auto w-[78%] overflow-hidden rounded-xl border bg-card shadow-xl shadow-brand/10 sm:-mt-8">
        <div className="bg-grid relative flex aspect-[1200/630] flex-col justify-end bg-gradient-to-br from-[#0b3a5e] to-[#0b72b9] p-4 sm:p-5">
          <span className="mb-2 block h-1 w-9 rounded-full bg-[#7fd4ff]" />
          <span className="font-heading text-base leading-tight font-bold text-white sm:text-xl">{t("Shared expense tracking for small teams")}</span>
          <span className="mt-1 text-[11px] text-white/75 sm:text-xs">{t("Free for up to five people")}</span>
        </div>
        <div className="space-y-0.5 px-3.5 py-2.5">
          <div className="text-[10px] tracking-wide text-muted-foreground uppercase">example.com</div>
          <div className="truncate text-sm font-semibold">{title}</div>
          <div className="truncate text-xs text-muted-foreground">{t("Snap a receipt, split it with the team, and export clean reports.")}</div>
        </div>
      </div>
      <div className="absolute top-[46%] -left-2 hidden rounded-lg border bg-card px-3 py-2 shadow-lg sm:block">
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className={fits ? "size-2 rounded-full bg-ok" : "size-2 rounded-full bg-warn"} />
          {t(fits ? "Title fits · {width}px of 580px" : "Too long · {width}px of 580px", { width })}
        </div>
      </div>
    </div>
  );
}
