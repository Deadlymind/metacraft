"use client";
import { useEffect, useMemo } from "react";
import { t } from "@/i18n";

/** A picture from the device. It is never uploaded; its address in the tags stays the one in the form. */
export type LocalPicture = { file: File; width: number; height: number };

export const mostBytes = 40 * 1024 * 1024;

/** Reads the size of a picture, or says in words why that does not work. */
export async function openPicture(file: File): Promise<LocalPicture> {
  if (file.size > mostBytes) throw new Error(t("That image is over 40 MB. Social images should be a few hundred kilobytes."));
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // A drawing without a size of its own has none to report.
    return { file, width: image.naturalWidth || 1200, height: image.naturalHeight || 630 };
  } catch {
    throw new Error(file.type.startsWith("image/") ? t("The image could not be read. Try a PNG or JPEG.") : t("That file is not an image."));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** An address for a file as long as it is shown, given back to the browser afterwards. */
export function useFileUrl(file: Blob | null): string | null {
  const url = useMemo(() => (file && typeof window !== "undefined" ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    if (!url) return;
    return () => {
      // React runs effects twice while developing, so the address is given back a moment later.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  }, [url]);
  return url;
}
