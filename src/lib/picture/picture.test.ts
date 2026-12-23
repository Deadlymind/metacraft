import { describe, expect, it } from "vitest";
import { buildPreset } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { coerceDesign, contrast, crop, defaultDesign, palettes } from "./design";
import { familyFor } from "./draw";
import { wordsFor } from "./words";

describe("a link picture", () => {
  it("says how much of it is cut off", () => {
    // 1600 × 1200 cut to 1.91:1 keeps 1600 / 1.91 = 837.7 of 1200 lines: 30 percent are lost at the ends.
    expect(crop({ width: 1600, height: 1200 }, 1.91)).toMatchObject({ lost: 30, from: "ends", exact: false });
    // 1200 × 630 in a square keeps 630 of 1200 columns: 47.5 percent are lost at the sides.
    expect(crop({ width: 1200, height: 630 }, 1)).toMatchObject({ lost: 48, from: "sides" });
    expect(crop({ width: 1200, height: 630 }, 1.91)).toMatchObject({ lost: 0, exact: true });
  });
  it("can be read in every palette", () => {
    // WCAG names 21 for black on white and 4.48 for #777 on white.
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    for (const { color1, color2, textColor } of palettes) for (const ground of [color1, color2]) expect(contrast(textColor, ground)).toBeGreaterThanOrEqual(3);
  });
  it("takes the words of the page until somebody writes others", () => {
    const project = buildPreset("blog") as Project;
    expect(wordsFor(project)).toEqual({ title: "How to Proof Sourdough in a Cold Kitchen", subtitle: "", label: "Crumb Notes" });
    expect(wordsFor(project, { ...defaultDesign, title: "Bread", label: "" })).toEqual({ title: "Bread", subtitle: "", label: "" });
    // Somebody who empties the field wants no title.
    expect(wordsFor(project, { ...defaultDesign, title: "" }).title).toBe("");
    project.meta.ogTitle = "";
    expect(wordsFor(project).title).toBe("How to Proof Sourdough in a Cold Kitchen");
  });
  it("never sets one word in two typefaces", () => {
    for (const text of ["Crème brûlée", "Zażółć gęślą jaźń", "Şehir ışığı", "Привет, HTML", "猫への謝り方"]) expect(familyFor("headline", "Stack", text)).toMatch(/^Stack, /);
    // Vietnamese, with letters in one piece and in parts
    for (const text of ["Phở bò", "Người đọc", "Một trang".normalize("NFD")]) expect(familyFor("headline", "Stack", text)).not.toContain("Stack");
    expect(familyFor("serif", "Stack", "Crème brûlée")).toMatch(/^Georgia/);
    expect(familyFor("headline", "", "Crème brûlée")).toMatch(/^"Segoe UI"/);
  });
  it("comes back from a draft with only what it knows", () => {
    expect(coerceDesign({ layout: "banner", color1: "#ABCDEF", color2: "red", angle: 900, title: "", letters: "comic" })).toEqual({ ...defaultDesign, layout: "banner", color1: "#ABCDEF", angle: 180, title: "" });
    expect(coerceDesign(null)).toEqual(defaultDesign);
  });
});
