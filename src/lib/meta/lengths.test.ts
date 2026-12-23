import { describe, expect, it } from "vitest";
import { descriptionReport, titleReport, withoutSiteName } from "./lengths";

describe("how long a text is", () => {
  it.each([
    ["", "empty"],
    ["About us", "short"],
    ["Report a Lost Umbrella", "good"],
    // Six letters that say “Contact”, and ten that say “All about apologising to a cat”
    ["お問い合わせ", "short"],
    ["猫への謝り方のすべて", "good"],
    ["How to Apologise to a Cat You Have Just Stepped On", "good"],
    ["How to Apologise to a Cat You Have Just Stepped On | Small Regrets", "long"],
  ])("the title “%s” is %s", (text, status) => {
    expect(titleReport(text).status).toBe(status);
  });
  it.each([
    [" \n ", "empty"],
    ["Sign in to your account.", "short"],
    ["Forty knots, each with a drawing and one thing it is good for.", "good"],
    ["傘の修理と貸し出し。月曜日から金曜日まで、駅の前で。", "good"],
    ["Open daily. ".repeat(20), "long"],
  ])("the description “%s” is %s", (text, status) => {
    expect(descriptionReport(text).status).toBe(status);
  });
  it("says what is lost, and counts letters as people do", () => {
    expect(titleReport("How to Apologise to a Cat You Have Just Stepped On | Small Regrets")).toMatchObject({ chars: 66, px: 618, lost: "Regrets" });
    expect(titleReport("Crème brûlée 👩‍🍳").chars).toBe(14);
  });
  it("finds the name of the site at either end", () => {
    expect(withoutSiteName("Cats | Small Regrets", "small regrets")).toBe("Cats");
    expect(withoutSiteName("Small Regrets: Cats", "Small Regrets")).toBe("");
    expect(withoutSiteName("Small Regrets - Cats - and dogs", "Small Regrets")).toBe("Cats - and dogs");
    expect(withoutSiteName("Small Regrets", "Small Regrets")).toBe("");
  });
});
