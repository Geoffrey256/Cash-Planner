import { addMonths, format, parseISO, subDays, isValid } from "date-fns";

export const HORIZONS = [
  { value: "1", label: "Monthly" },
  { value: "6", label: "Six months" },
  { value: "12", label: "Annual" },
  { value: "24", label: "Two years" },
  { value: "120", label: "10 years" },
  { value: "240", label: "20 years" },
  { value: "1200", label: "100 years" },
  { value: "custom", label: "Custom years" },
  { value: "dates", label: "Custom dates" },
];
export function planEnd(start: string, months: number): string {
  const date = parseISO(start);
  if (!isValid(date) || !Number.isInteger(months) || months < 1 || months > 96000) throw new Error("Choose a valid start date and whole planning duration (up to 8,000 years).");
  const end = subDays(addMonths(date, months), 1);
  if (end.getFullYear() > 9999) throw new Error("The plan must end before year 10,000.");
  return format(end, "yyyy-MM-dd");
}
export function horizonLabel(months: number): string {
  return HORIZONS.find(h => h.value === String(months))?.label ?? `${months / 12} years`;
}
