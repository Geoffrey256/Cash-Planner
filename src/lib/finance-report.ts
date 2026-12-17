import type { IncomePayment, IncomeStream, ExpenseEntry, DebtPayment, Debt, CashPlan, HouseholdFunding } from "./queries";
export type LedgerLine = { date: string; name: string; category: string; scope: string; inflow: number; outflow: number; kind: string };
export type ReportInput = { start: string; end: string; scope: string; streams: IncomeStream[]; payments: IncomePayment[]; expenses: ExpenseEntry[]; debts: Debt[]; repayments: DebtPayment[]; plans: CashPlan[]; funding: HouseholdFunding[] };
export function inPeriod(date: string | null, start: string, end: string): boolean { return !!date && date >= start && date <= end; }
export function householdBalance(funding: HouseholdFunding[], expenses: ExpenseEntry[], before: string, inclusive = true): number {
  const eligible = (date: string) => inclusive ? date <= before : date < before;
  return funding.filter(f => eligible(f.funded_on)).reduce((n, f) => n + Number(f.amount), 0) - expenses.filter(e => e.is_household && eligible(e.spent_on)).reduce((n, e) => n + Number(e.amount), 0);
}
export function buildReport(input: ReportInput) {
  const { start, end, scope } = input;
  const matches = (value: string) => scope === "all" || scope === value;
  const lines: LedgerLine[] = [];
  for (const p of input.payments) {
    const stream = input.streams.find(s => s.id === p.stream_id);
    if (stream && matches(stream.scope) && inPeriod(p.received_on, start, end)) lines.push({ date: p.received_on, name: stream.name, category: stream.category, scope: stream.scope, inflow: Number(p.amount), outflow: 0, kind: "Income received" });
  }
  for (const e of input.expenses) if (matches(e.scope) && inPeriod(e.spent_on, start, end)) lines.push({ date: e.spent_on, name: e.name, category: e.category, scope: e.scope, inflow: 0, outflow: Number(e.amount), kind: e.is_household ? "Household purchase" : "Expense" });
  for (const p of input.repayments) {
    const debt = input.debts.find(d => d.id === p.debt_id);
    if (debt && matches(debt.scope) && inPeriod(p.paid_on, start, end)) lines.push({ date: p.paid_on, name: debt.name, category: "repayment", scope: debt.scope, inflow: debt.direction === "owed_to_me" ? Number(p.amount) : 0, outflow: debt.direction === "i_owe" ? Number(p.amount) : 0, kind: "Debt repayment" });
  }
  lines.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  const inflow = lines.reduce((n, l) => n + l.inflow, 0);
  const outflow = lines.reduce((n, l) => n + l.outflow, 0);
  // A horizon amount is a total for the whole plan, never multiplied by its duration.
  const plans = input.plans.filter(p => matches(p.scope) && !!p.planned_on && p.planned_on <= end && (p.ends_on ?? p.planned_on) >= start);
  const plannedIn = plans.filter(p => p.direction === "in").reduce((n, p) => n + Number(p.planned_amount), 0);
  const plannedOut = plans.filter(p => p.direction === "out").reduce((n, p) => n + Number(p.planned_amount), 0);
  const household = matches("personal");
  return { lines, inflow, outflow, net: inflow - outflow, plans, plannedIn, plannedOut, openingPot: household ? householdBalance(input.funding, input.expenses, start, false) : 0, closingPot: household ? householdBalance(input.funding, input.expenses, end) : 0, funding: household ? input.funding.filter(f => inPeriod(f.funded_on, start, end)) : [] };
}
export function csvCell(value: string | number): string { const text = String(value); return `"${(/^[=+\-@\t\r]/.test(text) ? "'" : "") + text.replaceAll('"', '""')}"`; }
