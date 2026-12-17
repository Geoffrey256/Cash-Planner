import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export type IncomeStream = Row<"income_streams">;
export type IncomePayment = Row<"income_payments">;
export type ExpenseEntry = Row<"expense_entries">;
export type Investment = Row<"investments">;
export type Debt = Row<"debts">;
export type DebtPayment = Row<"debt_payments">;
export type Project = Row<"projects">;
export type CashPlan = Row<"cash_plans">;

export const incomeStreamsOptions = queryOptions({
  queryKey: ["income_streams"],
  queryFn: async () => {
    const rows: Row<"income_streams">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("income_streams")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const incomePaymentsOptions = queryOptions({
  queryKey: ["income_payments"],
  queryFn: async () => {
    const rows: Row<"income_payments">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("income_payments")
        .select("*")
        .order("received_on", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const expenseEntriesOptions = queryOptions({
  queryKey: ["expense_entries"],
  queryFn: async () => {
    const rows: Row<"expense_entries">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("expense_entries")
        .select("*")
        .order("spent_on", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const investmentsOptions = queryOptions({
  queryKey: ["investments"],
  queryFn: async () => {
    const rows: Row<"investments">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("investments")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const debtsOptions = queryOptions({
  queryKey: ["debts"],
  queryFn: async () => {
    const rows: Row<"debts">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("debts")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const debtPaymentsOptions = queryOptions({
  queryKey: ["debt_payments"],
  queryFn: async () => {
    const rows: Row<"debt_payments">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("debt_payments")
        .select("*")
        .order("paid_on", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const projectsOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: async () => {
    const rows: Row<"projects">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

export const cashPlansOptions = queryOptions({
  queryKey: ["cash_plans"],
  queryFn: async () => {
    const rows: Row<"cash_plans">[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("cash_plans")
        .select("*")
        .order("planned_on", { ascending: false })
        .order("id", { ascending: false })
        .range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});

/** Every list the overview reads, so one refresh updates all of them. */
export const overviewQueryKeys = [
  ["income_streams"],
  ["income_payments"],
  ["expense_entries"],
  ["investments"],
  ["debts"],
  ["projects"],
  ["cash_plans"],
] as const;

export type HouseholdFunding = Row<"household_funding">;
export const householdFundingOptions = queryOptions({
  queryKey: ["household_funding"],
  queryFn: async () => {
    const rows: HouseholdFunding[] = [];
    for (;;) {
      const { data, error } = await supabase.from("household_funding").select("*").order("funded_on", { ascending: false }).order("id", { ascending: false }).range(rows.length, rows.length + 499);
      if (error) throw new Error(error.message);
      if (!data.length) return rows;
      rows.push(...data);
    }
  },
});
