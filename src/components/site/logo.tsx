import Link from "next/link";
import { cn } from "@/lib/utils";

/** A pair of angle brackets holding one block: a tag with something in it. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="7" className="fill-brand" />
      <path
        d="M11.5 9.5 5.5 16l6 6.5M20.5 9.5l6 6.5-6 6.5"
        fill="none"
        className="stroke-brand-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="13.4" y="13.4" width="5.2" height="5.2" rx="1.2" className="fill-brand-foreground" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link translate="no" href="/" className={cn("flex items-center gap-2 font-heading text-[17px] font-bold tracking-tight", className)}>
      <LogoMark />
      <span>
        Meta<span className="text-brand">Craft</span>
      </span>
    </Link>
  );
}
