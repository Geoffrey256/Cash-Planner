export type Scope = "personal" | "business";

export type Frequency =
  | "one_off"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "semiannual"
  | "annual";

export const SCOPES: { value: Scope; label: string }[] = [
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
];

/**
 * monthsPerOccurrence is how many months pass between two occurrences,
 * so amount / monthsPerOccurrence gives the monthly equivalent.
 */
export const FREQUENCIES: { value: Frequency; label: string; monthsPerOccurrence: number }[] = [
  { value: "one_off", label: "One-off", monthsPerOccurrence: 0 },
  { value: "weekly", label: "Weekly", monthsPerOccurrence: 12 / 52 },
  { value: "biweekly", label: "Every two weeks", monthsPerOccurrence: 12 / 26 },
  { value: "monthly", label: "Monthly", monthsPerOccurrence: 1 },
  { value: "quarterly", label: "Quarterly", monthsPerOccurrence: 3 },
  { value: "semiannual", label: "Every six months", monthsPerOccurrence: 6 },
  { value: "annual", label: "Yearly", monthsPerOccurrence: 12 },
];

export function frequencyLabel(value: string): string {
  return FREQUENCIES.find((f) => f.value === value)?.label ?? value;
}

/** Expected amount converted to a per-month figure. One-off streams contribute nothing. */
export function monthlyEquivalent(amount: number, frequency: string): number {
  const f = FREQUENCIES.find((x) => x.value === frequency);
  if (!f || f.monthsPerOccurrence === 0) return 0;
  return amount / f.monthsPerOccurrence;
}

export const INCOME_CATEGORIES = [
  "salary",
  "business_sales",
  "freelance",
  "consultancy",
  "commission",
  "rent",
  "dividends",
  "interest",
  "gift",
  "other",
] as const;

export const EXPENSE_CATEGORIES = [
  "rent",
  "utilities",
  "food",
  "transport",
  "airtime",
  "salaries",
  "supplies",
  "marketing",
  "loan_repayment",
  "savings",
  "tax",
  "other",
] as const;

export const INVESTMENT_TYPES = [
  "land",
  "treasury_bills",
  "bonds",
  "sacco",
  "fixed_deposit",
  "stocks",
  "business_equity",
  "crypto",
  "mobile_money",
  "other",
] as const;

const LABELS: Record<string, string> = {
  salary: "Salary",
  business_sales: "Business sales",
  freelance: "Freelance",
  consultancy: "Consultancy",
  commission: "Commission",
  rent: "Rent",
  dividends: "Dividends",
  interest: "Interest",
  gift: "Gift",
  utilities: "Utilities",
  food: "Food",
  transport: "Transport",
  airtime: "Airtime & data",
  salaries: "Salaries",
  supplies: "Supplies",
  marketing: "Marketing",
  loan_repayment: "Loan repayment",
  savings: "Savings",
  tax: "Tax",
  land: "Land",
  treasury_bills: "Treasury bills",
  bonds: "Bonds",
  sacco: "SACCO",
  fixed_deposit: "Fixed deposit",
  stocks: "Stocks",
  business_equity: "Business equity",
  crypto: "Crypto",
  mobile_money: "Mobile money",
  other: "Other",
};

export function categoryLabel(value: string): string {
  if (Object.hasOwn(LABELS, value)) return LABELS[value] ?? value;
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

export const PAYMENT_METHODS = [
  "Bank",
  "Mobile money",
  "Cash",
  "Card",
  "Cheque",
  "Other",
] as const;
