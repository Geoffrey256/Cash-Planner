import { describe, it, expect } from "vitest";
import { buildReport, householdBalance, csvCell, type ReportInput } from "./finance-report";
import { planEnd } from "./planning";
import type { ExpenseEntry, HouseholdFunding, CashPlan } from "./queries";
const funding = [{ amount: 50000, funded_on: "2026-12-16" }, { amount: 20000, funded_on: "2026-12-17" }] as HouseholdFunding[];
const expenses = [{ name: "Food", amount: 30000, spent_on: "2026-12-16", is_household: true, scope: "personal", category: "food" }, { name: "Milk", amount: 10000, spent_on: "2026-12-17", is_household: true, scope: "personal", category: "food" }] as ExpenseEntry[];
const base: ReportInput = { start: "2026-12-17", end: "2026-12-17", scope: "all", funding, expenses, streams: [], payments: [], debts: [], repayments: [], plans: [] };
describe("household and period rules", () => {
  it("carries unused money into the next day", () => { expect(householdBalance(funding, expenses, "2026-12-17", false)).toBe(20000); expect(householdBalance(funding, expenses, "2026-12-17")).toBe(30000); });
  it("counts actual purchases once, not household funding", () => { const r = buildReport(base); expect(r.outflow).toBe(10000); expect(r.inflow).toBe(0); expect(r.net).toBe(-10000); expect(r.lines).toHaveLength(1); expect(r.openingPot).toBe(20000); expect(r.closingPot).toBe(30000); });
  it("excludes household movements from business reports", () => { const r = buildReport({ ...base, scope: "business" }); expect(r.outflow).toBe(0); expect(r.funding).toHaveLength(0); expect(r.closingPot).toBe(0); });
  it("includes both boundary dates and excludes outside dates", () => { const r = buildReport({ ...base, start: "2026-12-16" }); expect(r.outflow).toBe(40000); expect(buildReport({ ...base, start: "2026-12-18", end: "2026-12-19" }).outflow).toBe(0); });
  it("keeps overlapping long-term plans separate from actual cash", () => { const r = buildReport({ ...base, plans: [{ name: "Goal", direction: "out", scope: "personal", planned_on: "2026-01-01", ends_on: "2125-12-31", planned_amount: 1000000, actual_amount: 200000, horizon_months: 1200 }] as CashPlan[] }); expect(r.plannedOut).toBe(1000000); expect(r.outflow).toBe(10000); });
  it("treats repayments in the correct cash direction", () => { const r = buildReport({ ...base, expenses: [], debts: [{ id: "a", name: "Loan", direction: "i_owe", scope: "personal" }, { id: "b", name: "Credit", direction: "owed_to_me", scope: "personal" }] as ReportInput["debts"], repayments: [{ debt_id: "a", amount: 400, paid_on: "2026-12-17" }, { debt_id: "b", amount: 200, paid_on: "2026-12-17" }] as ReportInput["repayments"] }); expect(r.outflow).toBe(400); expect(r.inflow).toBe(200); });
  it("escapes spreadsheet formulas and quotes", () => { expect(csvCell('=SUM(1,2)')).toBe('"\'=SUM(1,2)"'); expect(csvCell('a"b')).toBe('"a""b"'); });
});
describe("planning horizons", () => {
  it.each([[1,"2026-01-31"], [6,"2026-06-30"], [12,"2026-12-31"], [24,"2027-12-31"], [120,"2035-12-31"], [240,"2045-12-31"], [1200,"2125-12-31"], [1800,"2175-12-31"]])("supports %s months", (months, end) => { expect(planEnd("2026-01-01", Number(months))).toBe(end); });
  it("rejects invalid durations", () => { expect(() => planEnd("2026-01-01", 0)).toThrow(); expect(() => planEnd("invalid", 12)).toThrow(); });
});
