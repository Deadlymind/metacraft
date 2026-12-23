import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { DesignNote } from "@/design/DesignSwitch";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "MetaCraft generates meta tags, previews and social images entirely in your browser. No uploads, no accounts, no database and no tracking.",
  alternates: { canonical: "/privacy/" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "The short version",
    body: [
      "MetaCraft never receives what you type, paste or add. The form, the previews, the generated code, the HTML audit and the image maker all run as code inside your own browser tab. We have no servers that process your content, no database and no user accounts.",
    ],
  },
  {
    title: "What happens to your text and HTML",
    body: [
      "The page details you enter are kept in the tab's memory and turned into tags there. HTML that you paste into the import dialog is parsed by your browser's built-in parser, in a detached document: its scripts are not run and its images, stylesheets and links are not loaded.",
      "Copying puts the generated code on your clipboard. Downloading saves a file through your browser's normal download mechanism. MetaCraft never reads your clipboard.",
    ],
  },
  {
    title: "What happens to your images",
    body: [
      "A social image or logo that you add is read from your device with the standard File API and held in the tab's memory so it can be drawn in the previews and the image maker. It is not uploaded, and it is not saved with a project. Closing or reloading the tab discards it.",
      "Images made with the image maker are drawn on a canvas in your browser and saved as a local download.",
      "The image URL in the form is only written into the generated tags. The picture at that address is requested only if you press “Load the image from its URL”, in which case your browser fetches it straight from that server, as it would if you opened the address yourself.",
    ],
  },
  {
    title: "Data we collect",
    body: [
      "MetaCraft does not collect, store or transmit your content or any personal information.",
      "The site is delivered as static files. Like any website, the hosting provider that serves those files may keep standard technical access logs (such as IP address, browser type and time of request) for security and reliability. These logs never contain what you enter in the tool.",
    ],
  },
  {
    title: "Cookies and local storage",
    body: [
      "MetaCraft does not use tracking or advertising cookies. Three things are saved in your browser's local storage so they persist between visits: your light or dark theme preference, the form you are currently working on, and any projects you choose to save. They stay on your device, and you can remove them at any time by deleting the projects or clearing the site's data in your browser settings.",
    ],
  },
  {
    title: "Third parties",
    body: [
      "No third-party analytics, advertising or tracking scripts are loaded by the application. Fonts are bundled with the site rather than requested from a font service.",
    ],
  },
  {
    title: "Working offline",
    body: [
      "Once the generator has loaded you can disconnect from the internet and keep working. This is a simple way to verify that nothing is sent anywhere.",
    ],
  },
  {
    title: "Changes to this policy",
    body: ["If this policy changes, the updated version will be published on this page with a new revision date."],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="font-mono text-sm font-medium text-brand">&lt;privacy&gt;</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Privacy policy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: December 18, 2026</p>
      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-brand/30 bg-brand-soft/60 p-5">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" />
        <p className="text-[15px]">
          <strong>Your content stays on your device.</strong> MetaCraft has no backend: it cannot see, store or share what you
          type, paste or add.
        </p>
      </div>
      <div className="mt-10 space-y-10">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground">
              {s.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {s.title === "Cookies and local storage" ? <DesignNote /> : null}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
