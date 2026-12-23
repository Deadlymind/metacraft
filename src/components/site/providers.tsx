"use client";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Kit } from "@/kit";
import { pages } from "@/lib/site";
import { useCalmPresses } from "./double-press";

const all = [{ href: "/", title: "Home" }, ...pages];

/** Theme, messages, command palette, shortcuts and the launcher, for every page. */
export function Providers({ children }: { children: ReactNode }) {
  useCalmPresses();
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      {children}
      <Kit app="metacraft" pages={all} />
    </ThemeProvider>
  );
}
