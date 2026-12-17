import { describe, expect, it } from "vitest";
import { validateRepayment } from "./repayment";

describe("repayment validation", () => {
  it("accepts a partial repayment", () => {
    expect(() => validateRepayment(400, 1000)).not.toThrow();
  });
  it("accepts repayment of the exact balance", () => {
    expect(() => validateRepayment(1000, 1000)).not.toThrow();
  });
  it("rejects repayment above the remaining balance", () => {
    expect(() => validateRepayment(1200, 1000)).toThrow("exceeds the remaining balance");
  });
  it("rejects nonpositive or invalid repayment amounts", () => {
    for (const amount of [0, -400, NaN, Infinity]) {
      expect(() => validateRepayment(amount, 1000)).toThrow("positive repayment amount");
    }
  });
});
