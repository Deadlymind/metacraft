import type { Metadata, Viewport } from "next";
import { Stack_Sans_Headline, Stack_Sans_Text } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/site/providers";
import { DesignArrives } from "@/design/arrive";
import { Arrive } from "@/kit/Arrive";
import { site } from "@/lib/site";
import { LanguageRuntime } from "./language";
import "@/styles/base.css";

const headline = Stack_Sans_Headline({ variable: "--font-headline", subsets: ["latin", "latin-ext"], display: "swap" });
const text = Stack_Sans_Text({ variable: "--font-text", subsets: ["latin", "latin-ext"], display: "swap" });

const card = { url: "/social/en.png", width: 1200, height: 630, alt: "One page in the middle, with threads that lead to a search result, a chat and a feed" };

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" }, { url: "/icons/192.png", type: "image/png", sizes: "192x192" }], apple: "/icons/apple.png" },
  openGraph: { type: "website", siteName: site.name, title: site.title, description: site.description, url: "/", images: [card] },
  twitter: { card: "summary_large_image", title: site.title, description: site.description, images: [{ url: card.url, alt: card.alt }] },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f1f6" },
    { media: "(prefers-color-scheme: dark)", color: "#14141c" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${headline.variable} ${text.variable}`}>
      <head>
        <DesignArrives here="new" />
      </head>
      <body>
        <Arrive />
        <Providers>{children}</Providers>
        <LanguageRuntime />
      </body>
    </html>
  );
}
