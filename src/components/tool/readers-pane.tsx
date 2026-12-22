"use client";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { t } from "@/i18n";
import { Choose } from "@/components/form/controls";
import { ChatBubble, FeedPost, type Picture, SearchResult, TabStrip, VoiceBox } from "@/components/readers/readers";
import type { Project } from "@/lib/meta/types";
import { type ReaderId, type Reading, readers, remarks } from "@/lib/readers/model";

export type Device = "computer" | "phone";
export type Tone = "light" | "dark";

const never = () => () => undefined;
const nameOf = (id: ReaderId): string => readers.find((one) => one.id === id)?.name ?? "";

export function OneReader({ id, reading, picture, colour, device, remark }: { id: ReaderId; reading: Reading; picture: Picture; colour: string; device: Device; remark: string }) {
  const props = { reading, picture, colour };
  return (
    <section className={`reader reader-${id}`} data-reader={id} aria-label={t(nameOf(id))}>
      <h2 className="reader-name">{nameOf(id)}</h2>
      {id === "search" ? <SearchResult {...props} on={device} /> : id === "tab" ? <TabStrip {...props} /> : id === "chat" ? <ChatBubble {...props} /> : id === "feed" ? <FeedPost {...props} /> : <VoiceBox {...props} />}
      <p className="remark" translate="no">
        {remark}
      </p>
    </section>
  );
}

/** All five readers beside each other. A press on a part leads to the field it comes from. */
export function ReadersPane({ project, reading, picture, device, onDevice, tone, onTone, onPart }: { project: Project; reading: Reading; picture: Picture; device: Device; onDevice: (device: Device) => void; tone: Tone | null; onTone: (tone: Tone) => void; onPart: (part: string, reader: ReaderId) => void }) {
  const { resolvedTheme } = useTheme();
  const here = useSyncExternalStore(never, () => true, () => false);
  const own: Tone = here && resolvedTheme === "dark" ? "dark" : "light";
  const words = remarks(reading);
  return (
    <section className="pane pane-readers" aria-label={t("Readers")}>
      <div className="pane-top">
        <Choose label={t("Device")} value={device} options={[["computer", "Computer"], ["phone", "Phone"]]} onChange={onDevice} />
        <Choose label={t("Preview colour scheme")} value={tone ?? own} options={[["light", "Light"], ["dark", "Dark"]]} onChange={onTone} />
      </div>
      {/* Only a shortcut for the mouse: every field can be reached by keyboard in the form. */}
      <div
        className="readers"
        data-tone={tone ?? undefined}
        onClick={(event) => {
          const part = (event.target as Element).closest<HTMLElement>("[data-part]");
          const reader = part?.closest<HTMLElement>("[data-reader]")?.dataset.reader;
          if (part?.dataset.part && reader && !getSelection()?.toString()) onPart(part.dataset.part, reader as ReaderId);
        }}
      >
        {readers.map(({ id }) => (
          <OneReader key={id} id={id} reading={reading} picture={picture} colour={project.meta.themeColor} device={device} remark={id === "search" && device === "phone" ? words.phone : words[id]} />
        ))}
        <p className="stage-note">Drawings, not screenshots. Every app has its own letters and changes them when it likes, so treat the cuts as close estimates.</p>
      </div>
    </section>
  );
}
