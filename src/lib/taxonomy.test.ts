import { describe, expect, it } from "vitest";

import { categoryLabel, frequencyLabel, monthlyEquivalent } from "@/lib/taxonomy";

describe("monthlyEquivalent", () => {
  it("leaves a monthly amount as itself", () => {
    expect(monthlyEquivalent(1_000_000, "monthly")).toBe(1_000_000);
  });

  it("spreads a quarterly amount over three months", () => {
    expect(monthlyEquivalent(300_000, "quarterly")).toBeCloseTo(100_000, 6);
  });

  it("spreads a yearly amount over twelve months", () => {
    expect(monthlyEquivalent(1_200_000, "annual")).toBeCloseTo(100_000, 6);
  });

  it("counts a weekly amount as about 4.33 occurrences a month", () => {
    expect(monthlyEquivalent(100_000, "weekly")).toBeCloseTo(433_333.33, 1);
  });

  it("counts a biweekly amount as about 2.17 occurrences a month", () => {
    expect(monthlyEquivalent(100_000, "biweekly")).toBeCloseTo(216_666.67, 1);
  });

  it("contributes nothing for a one-off stream", () => {
    expect(monthlyEquivalent(5_000_000, "one_off")).toBe(0);
  });

  it("contributes nothing for an unknown frequency", () => {
    expect(monthlyEquivalent(5_000_000, "every full moon")).toBe(0);
  });
});

describe("labels", () => {
  it("turns a snake_case category into readable words", () => {
    expect(categoryLabel("business_sales")).toBe("Business sales");
    expect(categoryLabel("treasury_bills")).toBe("Treasury bills");
  });

  it("falls back to a capitalised word for an unknown category", () => {
    expect(categoryLabel("livestock")).toBe("Livestock");
  });

  it("names each frequency", () => {
    expect(frequencyLabel("semiannual")).toBe("Every six months");
    expect(frequencyLabel("biweekly")).toBe("Every two weeks");
  });
});
