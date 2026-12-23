"use client";
import { useEffect, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { toast } from "@/kit";
import { clearSavedWork } from "@/state/clear";
import { loadProjects } from "@/state/projects";
import { useLocale } from "@/use-locale";

/** What is deleted here does not come back, so the button says first how much there is and asks. */
export function ClearSavedWork() {
  useLocale();
  // How many projects there are, once the button was pressed. Null as long as nobody asked.
  const [projects, setProjects] = useState<number | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (projects !== null) {
      asked.current = true;
      question.current?.focus();
    } else if (asked.current) button.current?.focus();
  }, [projects]);

  if (projects === null)
    return (
      <button
        ref={button}
        type="button"
        className="btn"
        onClick={() => {
          loadProjects().then(
            (list) => setProjects(list.length),
            () => setProjects(0),
          );
        }}
      >
        Clear saved work
      </button>
    );
  return (
    <div ref={question} className="ask" role="group" tabIndex={-1} aria-labelledby="ask">
      <p id="ask" translate="no">
        {projects ? plural(projects, "This deletes your page, your list and {count} project for good.", "This deletes your page, your list and {count} projects for good.") : t("This deletes your page and your list for good.")}
      </p>
      <button
        type="button"
        className="btn main"
        onClick={() => {
          setProjects(null);
          clearSavedWork().then(
            () => toast.success("Saved work deleted, in both designs. Nothing of your pages is kept in this browser."),
            () => toast.error("This browser did not allow deleting the saved work. You can clear the data of this site in the browser settings."),
          );
        }}
      >
        Delete everything
      </button>
      <button type="button" className="btn" onClick={() => setProjects(null)}>
        Keep it
      </button>
    </div>
  );
}
