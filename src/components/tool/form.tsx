"use client";
import { ArrowDown, ArrowUp, ImageUp, Plus, Trash2, Wand2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { locale, plural, t } from "@/i18n";
import { readableSize } from "@/kit";
import { Field, Grow } from "@/components/form/fields";
import { drawingFor, Shown } from "@/components/readers/pictures";
import type { Issue, Section } from "@/lib/meta/audit";
import { withCrumbs, withFiles, withLanguages, withMeta, withQuestions, withSchema, withSchemaInHead } from "@/lib/meta/edit";
import { characterCount, descriptionReport, room, titleReport } from "@/lib/meta/lengths";
import { bingRules, robotsContent } from "@/lib/meta/tags";
import { type Crumb, type FaqItem, type FlatKind, type MetaState, most, type Project, type SchemaKind } from "@/lib/meta/types";
import { crop } from "@/lib/picture/design";
import type { LocalPicture } from "@/state/picture";
import { dataFields, dataKinds, fileFields, iconFields, pageFields, pictureFields, robotsFields, socialFields, type Spec, typeFields } from "./fields-list";

export const sections: readonly { id: Section; name: string }[] = [
  { id: "page", name: "Page" },
  { id: "social", name: "Social" },
  { id: "picture", name: "Picture" },
  { id: "robots", name: "Robots" },
  { id: "icons", name: "Icons" },
  { id: "languages", name: "Languages" },
  { id: "data", name: "Structured data" },
  { id: "files", name: "Files" },
];

/** The project as it is stored, the same in the language of the visitor, and the way to change it. */
export type FormProps = {
  source: Project;
  project: Project;
  issues: readonly Issue[];
  /** Fields that still hold what the example says, on a page that is somebody's own by now. */
  left: readonly string[];
  /** A label joins the changes of one field into one step for Undo. */
  onChange: (next: (now: Project) => Project, label: string) => void;
  onFix: (issue: Issue) => void;
};

/** The first thing that is wrong with a field, with its way out. */
function Note({ issue, onFix }: { issue: Issue; onFix: FormProps["onFix"] }) {
  return (
    <span className="field-issue" data-level={issue.level} translate="no">
      {issue.text}{" "}
      {issue.fix ? (
        <button type="button" className="act" onClick={() => onFix(issue)}>
          {issue.fix.label}
        </button>
      ) : null}
    </span>
  );
}

type Value = string | boolean;

/** One field of any kind, drawn from its entry in the list. */
function Entry({ spec, path, value, example, left, issue, meter, onFix, onValue }: { spec: Spec; path: string; value: Value; example: boolean; left?: boolean; issue?: Issue; meter?: ReactNode; onFix: FormProps["onFix"]; onValue: (value: Value) => void }) {
  const { name, hint, strand, type, choices, placeholder, digits, half } = spec;
  const className = half ? "entry half" : "entry";
  if (type === "check") {
    return (
      <div className={className} data-field={path}>
        <label className="check">
          <input type="checkbox" checked={value === true} onChange={(event) => onValue(event.target.checked)} />
          <span>
            {name}
            {hint ? <span className="field-hint">{hint}</span> : null}
          </span>
        </label>
        {issue ? <Note issue={issue} onFix={onFix} /> : null}
      </div>
    );
  }
  const text = String(value);
  // Example texts are translated on the page like every other text of the app, the visitor's own never.
  const own = example ? {} : { "data-user-content": "" };
  return (
    <div className={className} data-field={path} data-left={left || undefined}>
      <Field name={name} hint={hint} strand={strand} meter={meter} issue={issue ? <Note issue={issue} onFix={onFix} /> : undefined}>
        {(ids) => {
          if (type === "choice")
            return (
              <select {...ids} value={text} onChange={(event) => onValue(event.target.value)}>
                {choices?.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
                {choices?.some(([id]) => id === text) ? null : <option value={text}>{text}</option>}
              </select>
            );
          if (type === "grow") return <Grow {...ids} {...own} single dir="auto" value={text} placeholder={placeholder ? t(placeholder) : undefined} onChange={onValue} />;
          // An address is often longer than its field. It wraps, so that its end can be read as well.
          if (type === "address") return <Grow {...ids} {...own} single dir="ltr" inputMode="url" spellCheck={false} autoCapitalize="none" autoComplete="off" value={text} placeholder={placeholder ? t(placeholder) : undefined} onChange={onValue} />;
          if (type === "area") return <textarea {...ids} {...own} dir="auto" rows={Math.min(12, Math.max(3, text.split("\n").length + 1))} spellCheck={false} value={text} placeholder={placeholder ? t(placeholder) : undefined} onChange={(event) => onValue(event.target.value)} />;
          if (type === "colour")
            return (
              <span className="colour">
                <input type="color" aria-label={t("Pick a theme colour")} value={/^#[\da-f]{6}$/i.test(text) ? text : "#0b24d6"} onChange={(event) => onValue(event.target.value)} />
                <input {...ids} type="text" dir="ltr" spellCheck={false} autoComplete="off" value={text} placeholder="#0b24d6" onChange={(event) => onValue(event.target.value)} />
              </span>
            );
          return <input {...ids} {...own} type="text" inputMode={digits ? "numeric" : undefined} dir="auto" autoComplete="off" value={text} placeholder={placeholder ? t(placeholder) : undefined} onChange={(event) => onValue(event.target.value)} />;
        }}
      </Field>
    </div>
  );
}

const first = (issues: readonly Issue[], path: string): Issue | undefined => issues.find(({ field }) => field === path);
/** What the meter below the field already says. */
const isLength = ({ id }: Issue): boolean => /^(title|description):(none|short|long)$/.test(id);

function MetaFields({ fields, meters, ...form }: FormProps & { fields: readonly Spec[]; meters?: Record<string, ReactNode> }) {
  const { source, project, issues, left, onChange, onFix } = form;
  return (
    <div className="entries">
      {fields.map((spec) => {
        const key = spec.key as keyof MetaState;
        return <Entry key={key} spec={spec} path={key} value={project.meta[key]} example={Boolean(source.exampleFields?.includes(key))} left={left.includes(key)} issue={issues.find((one) => one.field === key && !(meters?.[key] && isLength(one)))} meter={meters?.[key]} onFix={onFix} onValue={(value) => onChange((now) => withMeta(now, { [key]: value }), key)} />;
      })}
    </div>
  );
}

/** How much of the room a text takes, as a line that runs over its mark. */
function Meter({ kind, text, issues, onFix }: { kind: "title" | "description"; text: string } & Pick<FormProps, "issues" | "onFix">) {
  const { chars, px, status, message } = kind === "title" ? titleReport(text) : descriptionReport(text);
  const limit = room[kind];
  const issue = issues.find((one) => one.field === kind && one.fix && isLength(one));
  return (
    <span className="meter" data-status={status} translate="no">
      <span className="meter-line" aria-hidden="true" style={{ "--full": Math.min(1.5, px / limit) } as CSSProperties} />
      <span>
        {characterCount(chars)}, {t("about {width} of {limit} pixels", { width: px, limit })}. {message}{" "}
        {issue?.fix ? (
          <button type="button" className="act" onClick={() => onFix(issue)}>
            {issue.fix.label}
          </button>
        ) : null}
      </span>
    </span>
  );
}

const usual: Partial<MetaState> = { iconIco: "/favicon.ico", iconSvg: "/icon.svg", iconApple: "/apple-touch-icon.png" };

export function PageForm(props: FormProps) {
  const { meta } = props.project;
  const { issues, onFix } = props;
  const meters = { title: <Meter kind="title" text={meta.title} issues={issues} onFix={onFix} />, description: <Meter kind="description" text={meta.description} issues={issues} onFix={onFix} /> };
  return <MetaFields {...props} fields={pageFields} meters={meters} />;
}

export function SocialForm(props: FormProps) {
  const { ogType } = props.project.meta;
  const more = ogType === "website" ? null : typeFields[ogType];
  return (
    <>
      <MetaFields {...props} fields={socialFields} />
      {more ? (
        <fieldset>
          <legend>{more.name}</legend>
          <MetaFields {...props} fields={more.fields} />
        </fieldset>
      ) : null}
    </>
  );
}

/** What is left of the picture at a shape, drawn over the whole of it. */
function Cut({ picture, ratio, name, children }: { picture: { width: number; height: number }; ratio: number; name: string; children: ReactNode }) {
  const { keptW, keptH, lost, from, exact } = crop(picture, ratio);
  return (
    <figure className="cut">
      <span className="cut-picture" style={{ aspectRatio: `${picture.width} / ${picture.height}` }}>
        {children}
        <span className="cut-frame" style={{ width: `${keptW * 100}%`, height: `${keptH * 100}%` }} aria-hidden="true" />
      </span>
      <figcaption>
        <b>{name}</b> <span translate="no">{exact || !lost ? t("Nothing is cut off.") : from === "sides" ? t("{count}% is cut off at the sides.", { count: lost }) : t("{count}% is cut off at the top and the bottom.", { count: lost })}</span>
      </figcaption>
    </figure>
  );
}

export function PictureForm({ picture, url, loaded, onPick, onRemove, onMake, onLoad, ...props }: FormProps & { picture: LocalPicture | null; url: string | null; loaded: boolean; onPick: () => void; onRemove: () => void; onMake: () => void; onLoad: (on: boolean) => void }) {
  const { meta } = props.project;
  const drawing = drawingFor(meta.ogImage);
  const size = picture ?? (drawing ? { width: drawing.width, height: drawing.height } : null);
  const shown = <Shown url={url} address={meta.ogImage} alt="" className="shot" />;
  return (
    <>
      <div className="picture-top">
        {size && (url || drawing) ? (
          <div className="cuts">
            <Cut picture={size} ratio={1.91} name={t("Large card")}>
              {shown}
            </Cut>
            <Cut picture={size} ratio={1} name={t("Small card")}>
              {shown}
            </Cut>
          </div>
        ) : (
          <p>Add the picture from your device to see it in the readers and how it is cut. It is not uploaded, and its address stays the one below.</p>
        )}
        {picture ? (
          <p className="picture-size">
            {t("{width} × {height} pixels, {size}.", { width: picture.width, height: picture.height, size: readableSize(picture.file.size) })} {picture.width >= 1200 && picture.height >= 630 ? t("Large enough for sharp cards.") : picture.width < 600 || picture.height < 315 ? t("Below 600 × 315. Large cards may fall back to a small thumbnail.") : t("Smaller than 1200 × 630, so it can look soft on a sharp screen.")}
          </p>
        ) : null}
        <div className="row">
          <button type="button" className="btn" onClick={onPick}>
            <ImageUp size={18} aria-hidden="true" />
            {picture ? "Replace" : "Choose a file"}
          </button>
          <button type="button" className="btn" onClick={onMake}>
            <Wand2 size={18} aria-hidden="true" />
            Make a picture
          </button>
          {picture ? (
            <button type="button" className="act" onClick={onRemove}>
              Remove
            </button>
          ) : null}
        </div>
      </div>
      <MetaFields {...props} fields={pictureFields} />
      {picture || drawing || !/^https?:\/\//i.test(meta.ogImage) ? null : (
        <div className="aside-note">
          <button type="button" className="act" onClick={() => onLoad(!loaded)}>
            {loaded ? "Stop loading the URL" : "Load the image from its URL"}
          </button>
          <p>Your browser then asks that server for the picture. MetaCraft does not do it by itself.</p>
        </div>
      )}
    </>
  );
}

export function RobotsForm(props: FormProps) {
  const { meta } = props.project;
  return (
    <>
      <MetaFields {...props} fields={robotsFields} />
      <p className="result-line">
        Result
        <code data-user-content="">{robotsContent(meta)}</code>
        {bingRules(meta).map((rule) => (
          <code key={rule} data-user-content="">
            Bingbot: {rule}
          </code>
        ))}
      </p>
    </>
  );
}

export function IconsForm(props: FormProps) {
  const { meta } = props.source;
  const open = (Object.keys(usual) as (keyof MetaState)[]).filter((key) => !meta[key]);
  return (
    <>
      <p>Paths to icon files on your site. MetaCraft writes the link tags; it does not create the files.</p>
      <MetaFields {...props} fields={iconFields} />
      <button type="button" className="btn" disabled={!open.length} onClick={() => props.onChange((now) => withMeta(now, Object.fromEntries(open.map((key) => [key, usual[key]]))), "icons")}>
        {open.length ? "Fill empty fields with the usual paths" : "All usual paths are filled in"}
      </button>
    </>
  );
}

const without = <T,>(list: readonly T[], at: number): T[] => list.filter((_, index) => index !== at);
const swapped = <T,>(list: readonly T[], at: number, by: number): T[] => {
  const next = [...list];
  [next[at], next[at + by]] = [next[at + by], next[at]];
  return next;
};
const replaced = <T,>(list: readonly T[], at: number, value: T): T[] => list.map((one, index) => (index === at ? value : one));

/** The buttons beside one entry of a list. */
function RowTools({ name, index, count, onMove, onRemove }: { name: string; index: number; count: number; onMove?: (by: number) => void; onRemove: () => void }) {
  return (
    <span className="row-tools">
      {onMove ? (
        <>
          <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onMove(-1)} aria-label={t("Move {name} up", { name })} title={t("Move up")}>
            <ArrowUp size={18} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={t("Move {name} down", { name })} title={t("Move down")}>
            <ArrowDown size={18} aria-hidden="true" />
          </button>
        </>
      ) : null}
      <button type="button" className="icon-btn" data-once="" onClick={onRemove} aria-label={t("Remove {name}", { name })} title={t("Remove")}>
        <Trash2 size={18} aria-hidden="true" />
      </button>
    </span>
  );
}

/** What a code stands for, in the language of the visitor. Nobody has to know that "sq" is Albanian. */
function languageName(code: string): string {
  try {
    const name = new Intl.DisplayNames(locale(), { type: "language", fallback: "none" }).of(code.trim());
    return name ?? "";
  } catch {
    return "";
  }
}

export function LanguagesForm({ onCheck, ...props }: FormProps & { onCheck: () => void }) {
  const { project, issues, onChange, onFix } = props;
  const { items, fallback } = project.languages;
  const set = (next: typeof items, label: string) => onChange((now) => withLanguages(now, { items: next }), label);
  return (
    <>
      <p>The same page in other languages. Every version carries the same list, and each one has to link back.</p>
      <ol className="rows">
        {items.map((item, index) => {
          const name = item.lang.trim() || t("language {number}", { number: index + 1 });
          const issue = first(issues, `languages.${index}.lang`) ?? first(issues, `languages.${index}.url`);
          return (
            <li key={index} className="row-card" data-field={`languages.${index}.lang`}>
              <span className="language-row">
                <input aria-label={t("Language {number}", { number: index + 1 })} type="text" dir="ltr" autoCapitalize="none" spellCheck={false} data-user-content="" value={item.lang} placeholder="de" onChange={(event) => set(replaced(items, index, { ...item, lang: event.target.value }), `lang${index}`)} />
                <span className="language-name" translate="no">
                  {languageName(item.lang)}
                </span>
                <span data-field={`languages.${index}.url`}>
                  <Grow single aria-label={t("Address of version {number}", { number: index + 1 })} inputMode="url" dir="ltr" autoCapitalize="none" autoComplete="off" spellCheck={false} data-user-content="" value={item.url} placeholder="https://" onChange={(url) => set(replaced(items, index, { ...item, url }), `url${index}`)} />
                </span>
                <RowTools name={name} index={index} count={items.length} onRemove={() => set(without(items, index), "remove")} />
              </span>
              {issue ? <Note issue={issue} onFix={onFix} /> : null}
            </li>
          );
        })}
      </ol>
      <div className="row">
        <button type="button" className="btn" disabled={items.length >= most.languages} onClick={() => set([...items, { lang: "", url: "" }], "add")}>
          <Plus size={18} aria-hidden="true" />
          Add a language
        </button>
        {items.length ? (
          <button type="button" className="act" onClick={onCheck}>
            Check whether they link back
          </button>
        ) : null}
      </div>
      <Entry spec={{ key: "fallback", name: "For everybody else (x-default)", type: "address", hint: "Shown to readers of all languages that are not in the list.", placeholder: "https://" }} path="languages.fallback" value={fallback} example={false} issue={first(issues, "languages.fallback")} onFix={onFix} onValue={(value) => onChange((now) => withLanguages(now, { fallback: String(value) }), "fallback")} />
    </>
  );
}

function Questions({ project, source, issues, left, onChange, onFix }: FormProps) {
  const { items } = project.schema.faq;
  const raw = source.schema.faq.items;
  const set = (next: FaqItem[], label: string) => onChange((now) => withQuestions(now, { items: next }), label);
  return (
    <>
      <ol className="rows">
        {items.map((item, index) => {
          const name = t("question {number}", { number: index + 1 });
          const issue = first(issues, `schema.faq.${index}.q`) ?? first(issues, `schema.faq.${index}.a`);
          return (
            <li key={index} className="row-card" data-field={`schema.faq.${index}.q`}>
              <RowTools name={name} index={index} count={items.length} onMove={(by) => set(swapped(raw, index, by), "move")} onRemove={() => set(without(raw, index), "remove")} />
              <Field name={t("Question {number}", { number: index + 1 })}>{(ids) => <Grow {...ids} single dir="auto" data-left={left.includes(`schema.faq.${index}.q`) || undefined} {...(item.exampleQ ? {} : { "data-user-content": "" })} value={item.q} onChange={(q) => set(replaced(raw, index, { ...raw[index], q, exampleQ: false }), `q${index}`)} />}</Field>
              <span data-field={`schema.faq.${index}.a`}>
                <Field name="Answer">{(ids) => <Grow {...ids} dir="auto" data-left={left.includes(`schema.faq.${index}.a`) || undefined} {...(item.exampleA ? {} : { "data-user-content": "" })} value={item.a} onChange={(a) => set(replaced(raw, index, { ...raw[index], a, exampleA: false }), `a${index}`)} />}</Field>
              </span>
              {issue ? <Note issue={issue} onFix={onFix} /> : null}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn" disabled={items.length >= most.questions} onClick={() => set([...raw, { q: "", a: "" }], "add")}>
        <Plus size={18} aria-hidden="true" />
        {items.length >= most.questions ? plural(most.questions, "{count} question is the most", "{count} questions are the most") : t("Add a question")}
      </button>
    </>
  );
}

function Crumbs({ project, source, issues, left, onChange, onFix }: FormProps) {
  const { items } = project.schema.breadcrumbs;
  const raw = source.schema.breadcrumbs.items;
  const set = (next: Crumb[], label: string) => onChange((now) => withCrumbs(now, { items: next }), label);
  return (
    <>
      <ol className="rows">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          const issue = first(issues, `schema.breadcrumbs.${index}.name`) ?? first(issues, `schema.breadcrumbs.${index}.url`);
          return (
            <li key={index} className="row-card" data-field={`schema.breadcrumbs.${index}.name`}>
              <span className="crumb-row">
                <input aria-label={t("Name of step {number}", { number: index + 1 })} type="text" dir="auto" data-left={left.includes(`schema.breadcrumbs.${index}.name`) || undefined} {...(item.exampleName ? {} : { "data-user-content": "" })} value={item.name} placeholder={t("Name")} onChange={(event) => set(replaced(raw, index, { ...raw[index], name: event.target.value, exampleName: false }), `n${index}`)} />
                <span data-field={`schema.breadcrumbs.${index}.url`}>
                  <Grow single aria-label={t("Address of step {number}", { number: index + 1 })} inputMode="url" dir="ltr" autoCapitalize="none" autoComplete="off" spellCheck={false} data-user-content="" data-left={left.includes(`schema.breadcrumbs.${index}.url`) || undefined} value={item.url} placeholder={last ? t("Optional for the last step") : "https://"} onChange={(url) => set(replaced(raw, index, { ...raw[index], url }), `u${index}`)} />
                </span>
                <RowTools name={t("step {number}", { number: index + 1 })} index={index} count={items.length} onMove={(by) => set(swapped(raw, index, by), "move")} onRemove={() => set(without(raw, index), "remove")} />
              </span>
              {issue ? <Note issue={issue} onFix={onFix} /> : null}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn" disabled={items.length >= most.crumbs} onClick={() => set([...raw, { name: "", url: "" }], "add")}>
        <Plus size={18} aria-hidden="true" />
        Add a step
      </button>
    </>
  );
}

export function DataForm({ open, onOpen, ...props }: FormProps & { open: SchemaKind | null; onOpen: (kind: SchemaKind | null) => void }) {
  const { source, project, issues, left, onChange, onFix } = props;
  const { schema } = project;
  const flip = (kind: SchemaKind, on: boolean) => {
    const start = <T,>(list: readonly T[], one: T) => (on && !list.length ? { on, items: [one] } : { on });
    onChange((now) => (kind === "faq" ? withQuestions(now, start(now.schema.faq.items, { q: "", a: "" })) : kind === "breadcrumbs" ? withCrumbs(now, start(now.schema.breadcrumbs.items, { name: "", url: "" })) : withSchema(now, kind, { on })), `on-${kind}`);
    onOpen(on ? kind : null);
  };
  return (
    <>
      <p>Says in a form for machines what the page is. It makes a page eligible for a richer result, and the search engine decides. Empty fields reuse what you entered elsewhere.</p>
      <ul className="kinds">
        {dataKinds.map(({ id, name, text }) => {
          const { on } = schema[id];
          const own = issues.filter(({ field, section }) => section === "data" && field.startsWith(`schema.${id}`));
          const flat = id !== "faq" && id !== "breadcrumbs";
          return (
            <li key={id} data-on={on || undefined} data-field={`schema.${id}`}>
              <span className="kind-top">
                <label className="check">
                  <input type="checkbox" checked={on} onChange={(event) => flip(id, event.target.checked)} />
                  <span>
                    <b>{name}</b>
                    <span className="field-hint">{text}</span>
                  </span>
                </label>
                {on ? (
                  <button type="button" className="act" aria-expanded={open === id} onClick={() => onOpen(open === id ? null : id)}>
                    {open === id ? "Close" : own.length ? plural(own.length, "{count} remark", "{count} remarks") : t("Edit")}
                  </button>
                ) : null}
              </span>
              {on && open === id ? (
                <div className="kind-body">
                  {own.filter(({ field }) => field === `schema.${id}`).map((issue) => (
                    <Note key={issue.id} issue={issue} onFix={onFix} />
                  ))}
                  {flat ? (
                    <div className="entries">
                      {(dataFields[id as FlatKind] as readonly Spec[]).map((spec) => {
                        if (id === "event" && spec.key === "previousStartDate" && schema.event.status !== "EventRescheduled") return null;
                        const path = `schema.${id}.${spec.key}`;
                        const example = Boolean(source.exampleFields?.includes(path)) || (path === "schema.product.name" && source.schema.product.exampleName);
                        return <Entry key={spec.key} spec={spec} path={path} value={(schema[id] as unknown as Record<string, Value>)[spec.key]} example={example} left={left.includes(path)} issue={first(issues, path)} onFix={onFix} onValue={(value) => onChange((now) => withSchema(now, id as FlatKind, { [spec.key]: value }), path)} />;
                      })}
                    </div>
                  ) : id === "faq" ? (
                    <Questions {...props} />
                  ) : (
                    <Crumbs {...props} />
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <label className="check">
        <input type="checkbox" checked={schema.inHead} onChange={(event) => onChange((now) => withSchemaInHead(now, event.target.checked), "inHead")} />
        <span>
          Include in the head
          <span className="field-hint">Off keeps the JSON-LD in its own output only.</span>
        </span>
      </label>
    </>
  );
}

export function FilesForm(props: FormProps) {
  const { project, issues, onChange, onFix } = props;
  const list = (fields: readonly Spec[]) => (
    <div className="entries">
      {fields.map((spec) => {
        const key = spec.key as keyof Project["files"];
        if (key === "disallow" && project.files.robotsMode === "block") return null;
        return <Entry key={key} spec={spec} path={key} value={project.files[key]} example={false} issue={first(issues, key)} onFix={onFix} onValue={(value) => onChange((now) => withFiles(now, { [key]: value }), key)} />;
      })}
    </div>
  );
  return (
    <>
      <fieldset>
        <legend translate="no">robots.txt</legend>
        <p>For the whole site. It lives at the root of the domain.</p>
        {list(fileFields.robots)}
      </fieldset>
      <fieldset>
        <legend translate="no">sitemap.xml</legend>
        {list(fileFields.sitemap)}
      </fieldset>
    </>
  );
}
