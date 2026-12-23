import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { site } from "@/lib/site";
import "@/styles/words.css";

export const metadata: Metadata = {
  title: { absolute: `Page not found | ${site.name}` },
  robots: { index: false },
};

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="content" className="words lost">
        <h1>This page could not be found</h1>
        <p className="words-lead">The thread ends here. The link may be broken, or the page may have moved.</p>
        <svg className="lost-thread" viewBox="0 0 720 150" aria-hidden="true">
          <path d="M0 24h210c90 0 60 86 130 86 58 0 66-66 22-66-50 0-42 88 34 88 60 0 74-52 128-52" />
          <path d="m524 80 20-9M524 80l22 2M524 80l17 13" className="lost-end" />
        </svg>
        <p className="lost-links">
          <Link className="btn main" href="/generator/">
            Open the generator
          </Link>
          <Link className="btn" href="/">
            Home
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
