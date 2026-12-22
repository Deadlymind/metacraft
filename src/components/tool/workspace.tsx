"use client";
import { useEffect, useState } from "react";
import { firstPage, type Page, Stage } from "@/components/home/stage";
import { take } from "@/state/handover";

export function Workspace() {
  const [page, setPage] = useState<Page>(firstPage);
  useEffect(() => {
    take().then((work) => {
      if (work) setPage(work);
    });
  }, []);
  return (
    <main id="content">
      <Stage page={page} onPage={setPage} />
    </main>
  );
}
