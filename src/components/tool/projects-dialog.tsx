"use client";

import { useState } from "react";
import { FolderOpen, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { locale, t } from "@/i18n";
import type { SavedProject } from "@/lib/meta/storage";

function when(timestamp: number): string {
  if (!timestamp) return "";
  try {
    return new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function ProjectsDialog({
  open,
  onOpenChange,
  projects,
  suggestedName,
  onSave,
  onLoad,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: SavedProject[];
  suggestedName: string;
  onSave: (name: string) => void;
  onLoad: (project: SavedProject) => void;
  onDelete: (project: SavedProject) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const value = name ?? suggestedName;
  const exists = projects.some((p) => p.name.toLowerCase() === value.trim().toLowerCase());

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setName(null);
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>Projects</DialogTitle>
          <DialogDescription>Saved in this browser&apos;s local storage. Nothing is sent anywhere, and clearing site data removes them.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) {
              onSave(value.trim());
              setName(null);
            }
          }}
        >
          <Label htmlFor="project-name">Save the current form as</Label>
          <div className="flex gap-2">
            <Input id="project-name" value={value} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Project name" autoComplete="off" />
            <Button type="submit" disabled={!value.trim()} className="bg-brand text-brand-foreground hover:bg-brand/90">
              <Save /> {exists ? "Overwrite" : "Save"}
            </Button>
          </div>
        </form>
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Saved projects</h3>
          {projects.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Nothing saved yet.</p>
          ) : (
            <ul className="scroll-thin max-h-72 divide-y overflow-y-auto rounded-lg border">
              {projects.map((p) => (
                <li key={p.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div translate="no" dir="auto" className="truncate text-sm font-medium">{p.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {when(p.savedAt)}
                      {p.data.meta.canonical ? ` · ${p.data.meta.canonical}` : ""}
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => onLoad(p)}>
                    <FolderOpen /> Open
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" translate="no" aria-label={t("Delete {name}", { name: p.name })} onClick={() => onDelete(p)}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
