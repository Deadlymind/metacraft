"use client";
import { Bookmark, ImageOff, Lock, MessageCircle, Search, Volume2, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { locale, t } from "@/i18n";
import { toast } from "@/kit";
import { oneLine } from "@/lib/text/measure";
import { type ReaderId, type Reading, spoken } from "@/lib/readers/model";
import { isColour } from "@/lib/meta/values";
import { drawingFor, Shown } from "./pictures";

export type Picture = { url: string | null; address: string; alt: string };

type Props = { reading: Reading; picture: Picture; colour: string };

/** Lines as they were measured. They never wrap again. */
const Lines = ({ lines, className, part, empty }: { lines: string[]; className: string; part: string; empty?: string }) => (
  <span className={`${className} lines`} data-part={part} dir="auto" {...(lines.length ? { "data-user-content": "", translate: "no" as const } : { "data-empty": "" })}>
    {lines.length ? lines.map((line, index) => <span key={index}>{line}</span>) : <span>{empty}</span>}
  </span>
);

/** The first letter of the site on its own colour, where the icon would stand. */
function Dot({ reading, colour }: { reading: Reading; colour: string }) {
  const letter = Array.from(reading.search.site)[0]?.toUpperCase() ?? "?";
  return (
    <span className="dot" aria-hidden="true" translate="no" style={isColour(colour) ? ({ "--dot": colour } as CSSProperties) : undefined}>
      {letter}
    </span>
  );
}

function Frame({ picture, square }: { picture: Picture; square?: boolean }) {
  return (
    <span className={square ? "frame square" : "frame"} data-part="picture">
      {picture.url || drawingFor(picture.address) ? (
        <Shown url={picture.url} address={picture.address} alt="" className="shot" />
      ) : (
        <span className="frame-empty">
          <ImageOff size={20} aria-hidden="true" />
          <span>{picture.address ? "Picture not loaded" : "No picture"}</span>
        </span>
      )}
    </span>
  );
}

/** What structured data may add below a result. */
function Extras({ reading }: { reading: Reading }) {
  const { stars, facts } = reading.search.extra;
  if (stars === null && !facts.length) return null;
  return (
    <span className="result-extra" translate="no">
      {stars === null ? null : (
        <span className="stars" aria-hidden="true" style={{ "--stars": Math.max(0, Math.min(5, stars)) } as CSSProperties}>
          ★★★★★
        </span>
      )}
      {facts.map((fact) => (
        <span key={fact}>{fact}</span>
      ))}
    </span>
  );
}

/** What somebody may have typed to find the page: its first words. */
const query = (title: string): string => oneLine(title.split(/[|–—:]/)[0]).split(" ").slice(0, 5).join(" ").toLocaleLowerCase();

export function SearchResult({ reading, colour, on }: Props & { on?: "computer" | "phone" }) {
  const { search, phone } = reading;
  const face = (
    <span className="result-site">
      <Dot reading={reading} colour={colour} />
      <span>
        <span className="result-name" data-user-content="" translate="no" dir="auto">
          {search.site}
        </span>
        <span className="result-trail" data-part="address" data-user-content="" translate="no" dir="ltr">
          {search.trail.join(" › ")}
        </span>
      </span>
    </span>
  );
  return (
    <div className="drawing result" data-box="" data-hidden={search.hidden || undefined}>
      <span className="result-query" aria-hidden="true">
        <Search size={16} />
        <span data-user-content="" translate="no" dir="auto">
          {query(search.title.lines.join(" ").replace(/…$/, ""))}
        </span>
      </span>
      {on === "phone" ? null : (
        <span className={on ? "result-body" : "result-body for-computer"}>
          {face}
          <Lines className="result-title" part="title" lines={search.title.lines} empty={t("No title")} />
          <Lines className="result-text" part="description" lines={search.description.lines} empty={t("The search engine picks a sentence from the page.")} />
          <Extras reading={reading} />
        </span>
      )}
      {on === "computer" ? null : (
        <span className={on ? "result-body on-phone" : "result-body on-phone for-phone"}>
          {face}
          <Lines className="result-title" part="title" lines={phone.title.lines} empty={t("No title")} />
          <Lines className="result-text" part="description" lines={phone.description.lines} empty={t("The search engine picks a sentence from the page.")} />
          <Extras reading={reading} />
        </span>
      )}
    </div>
  );
}

export function TabStrip({ reading, colour }: Props) {
  const { tab, chat } = reading;
  return (
    <div className="drawing strip" data-box="">
      <span className="strip-tabs">
        <span className="strip-tab" data-lost={tab.title.lost ? "" : undefined}>
          <Dot reading={reading} colour={colour} />
          <Lines className="strip-title" part="title" lines={tab.title.lines.length ? tab.title.lines : chat.host ? [chat.host] : []} empty={t("Untitled")} />
          <X size={14} aria-hidden="true" />
        </span>
        <span className="strip-other" aria-hidden="true" />
      </span>
      <span className="strip-bar">
        <Lock size={13} aria-hidden="true" />
        <span data-user-content="" translate="no" dir="ltr">
          {reading.search.trail.join("/")}
        </span>
      </span>
      <span className="strip-marks">
        <Bookmark size={14} aria-hidden="true" />
        <Lines className="strip-mark" part="bookmark" lines={tab.bookmark.lines} empty={t("Untitled")} />
      </span>
    </div>
  );
}

export function ChatBubble({ reading, picture }: Props) {
  const { chat } = reading;
  return (
    <div className="drawing talk" data-box="">
      <span className="bubble mine">
        <span className={chat.large ? "link-card" : "link-card small"}>
          <Frame picture={picture} square={!chat.large} />
          <span className="link-words">
            <Lines className="link-title" part="title" lines={chat.title.lines} empty={chat.host || t("No title")} />
            {chat.description.lines.length ? <Lines className="link-text" part="description" lines={chat.description.lines} /> : null}
            <span className="link-host" data-user-content="" translate="no">
              {chat.host}
            </span>
          </span>
        </span>
        <span className="bubble-text">This is about you.</span>
      </span>
      <span className="bubble">
        <span className="bubble-text">I said sorry.</span>
      </span>
    </div>
  );
}

export function FeedPost({ reading, picture }: Props) {
  const { feed } = reading;
  return (
    <div className="drawing post" data-box="">
      <span className="post-who">
        <span className="post-face" aria-hidden="true" translate="no">
          TL
        </span>
        <span>
          <b translate="no">Tove Lind</b>
          <span className="post-when">2 hours ago</span>
        </span>
      </span>
      <span className="post-text">Asking for a friend.</span>
      <span className={feed.large ? "post-card" : "post-card small"}>
        <Frame picture={picture} square={!feed.large} />
        <span className="post-words">
          <span className="post-host" data-part="address" data-user-content="" translate="no">
            {feed.host}
          </span>
          <Lines className="post-title" part="title" lines={feed.title.lines} empty={feed.host || t("No title")} />
        </span>
      </span>
      <span className="post-foot" aria-hidden="true">
        <MessageCircle size={16} />
        <i />
      </span>
    </div>
  );
}

/** Reads the page aloud with a voice that is installed on the device, so that no word leaves it. */
async function hear(reading: Reading): Promise<"done" | "none"> {
  if (!("speechSynthesis" in window)) return "none";
  const voices = async () => {
    const now = speechSynthesis.getVoices();
    if (now.length) return now;
    await new Promise((resolve) => {
      speechSynthesis.addEventListener("voiceschanged", resolve, { once: true });
      setTimeout(resolve, 900);
    });
    return speechSynthesis.getVoices();
  };
  const lang = (reading.lang || locale()).toLowerCase().split(/[-_]/)[0];
  const own = (await voices()).filter((voice) => voice.localService);
  const voice = own.find((one) => one.lang.toLowerCase().startsWith(lang)) ?? own.find((one) => one.default) ?? own[0];
  if (!voice) return "none";
  const { title, picture } = spoken(reading);
  speechSynthesis.cancel();
  await new Promise<void>((resolve) => {
    const words = new SpeechSynthesisUtterance([title, picture].filter(Boolean).join(". "));
    words.voice = voice;
    words.lang = voice.lang;
    words.onend = () => resolve();
    words.onerror = () => resolve();
    speechSynthesis.speak(words);
  });
  return "done";
}

export function VoiceBox({ reading }: Props) {
  const [speaking, setSpeaking] = useState(false);
  const { voice } = reading;
  const words = spoken(reading);
  return (
    <div className="drawing voice" data-box="">
      <span className="voice-title" data-part="title" dir="auto" {...(voice.title ? { "data-user-content": "", translate: "no" as const } : {})}>
        {words.title}
      </span>
      <span className="voice-picture" data-part="picture" dir="auto" data-user-content={voice.alt ? "" : undefined} translate="no">
        {words.picture || t("No picture")}
      </span>
      <button
        type="button"
        className="voice-play"
        data-once=""
        onClick={() => {
          if (speaking) {
            speechSynthesis.cancel();
            setSpeaking(false);
            return;
          }
          setSpeaking(true);
          hear(reading).then((how) => {
            setSpeaking(false);
            if (how === "none") toast.info(t("This browser has no voice of its own. The words above are what a screen reader would say."));
          });
        }}
      >
        <Volume2 size={18} aria-hidden="true" />
        {speaking ? "Stop" : "Hear it"}
      </button>
    </div>
  );
}

const drawn: Record<ReaderId, (props: Props) => ReactNode> = { search: SearchResult, tab: TabStrip, chat: ChatBubble, feed: FeedPost, voice: VoiceBox };

export function Reader({ id, name, remark, second, pressed, onPress, ...props }: Props & { id: ReaderId; name: string; remark: string; second?: string; pressed?: boolean; onPress?: () => void }) {
  const Drawing = drawn[id];
  return (
    <section className={`reader reader-${id}`} data-reader={id} aria-label={t(name)}>
      <h2 className="reader-name">
        {onPress ? (
          <button type="button" aria-pressed={pressed} onClick={onPress}>
            {name}
          </button>
        ) : (
          name
        )}
      </h2>
      <Drawing {...props} />
      <p className={second ? "remark for-computer" : "remark"} translate="no">
        {remark}
      </p>
      {second ? (
        <p className="remark for-phone" translate="no">
          {second}
        </p>
      ) : null}
    </section>
  );
}
