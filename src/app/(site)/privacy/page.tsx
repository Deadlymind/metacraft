import type { Metadata } from "next";
import { ClearSavedWork } from "@/components/site/clear-saved-work";
import { DesignNote } from "@/design/DesignSwitch";
import { site } from "@/lib/site";
import "@/styles/words.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Your page stays on your device. What this browser keeps, for how long, and how to clear it.",
  alternates: { canonical: "/privacy/" },
  openGraph: { url: "/privacy/" },
};

export default function Page() {
  return (
    <main id="content" className="words">
      <h1>Your page stays on your device</h1>
      <p className="words-lead">MetaCraft has no server that could receive a page. What you type, paste or add is handled by your own browser, and nobody else gets to see it.</p>

      <section>
        <h2>What this browser keeps</h2>
        <div>
          <p>The page you are working on with its picture, your list of many pages, the projects you save, your language and your light or dark theme. All of it stays in the storage of this browser until you delete it. If you clear the data of this site or use a private window, it is gone.</p>
          <p>MetaCraft has two designs, a classic and a new one. What you save in the classic design turns up in the new one too. The button below deletes the pages, lists and projects of both. Your language and your theme stay.</p>
          <ClearSavedWork />
        </div>
      </section>

      <section>
        <h2>What leaves your device</h2>
        <div>
          <p>Your browser loads the files of this site. Like any website, the company that hosts them may note the address and the time of such a visit for a while. Your text is never part of that.</p>
          <p>The picture address in the form is only text. Your browser asks for that picture when you press “Load the image from its URL”, and then the server at that address sees a visit from you.</p>
          <p>“Hear it” uses only voices that are installed on your device.</p>
          <p>A file that you send to another Loadout app stays in this browser too.</p>
        </div>
      </section>

      <section>
        <h2>Nobody counts or follows you</h2>
        <div>
          <p>There are no advertising or tracking cookies and no analytics, and the fonts come from this site. You can load a page once, switch off the network and go on working.</p>
          <DesignNote />
        </div>
      </section>

      <section>
        <h2>See for yourself</h2>
        <div>
          <p>
            <a href={site.source}>The source code is public.</a>
          </p>
          <p>This page was last changed on 23 December 2026.</p>
        </div>
      </section>
    </main>
  );
}
