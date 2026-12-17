import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, PageHeader, ScopeSwitch } from "@/components/app-shell";
import { DeleteButton } from "@/components/delete-button";
import {
  DateField,
  NumberField,
  SelectField,
  TextField,
  TextareaField,
} from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDeleteRow, useInsertRow, useUpdateRow } from "@/lib/mutations";
import { expenseEntriesOptions, type ExpenseEntry } from "@/lib/queries";
import { formatDate, formatUGX, monthKey, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import {
  EXPENSE_CATEGORIES,
  FREQUENCIES,
  PAYMENT_METHODS,
  SCOPES,
  categoryLabel,
  frequencyLabel,
  type Frequency,
  type Scope,
} from "@/lib/taxonomy";

type ExpenseForm = {
  name: string;
  category: string;
  scope: string;
  amount: string;
  spent_on: string;
  payment_method: string;
  is_recurring: boolean;
  frequency: string;
  notes: string;
  is_household: boolean;
};

const EMPTY_FORM: ExpenseForm = {
  name: "",
  category: "utilities",
  scope: "personal",
  amount: "",
  spent_on: todayISO(),
  payment_method: "Mobile money",
  is_recurring: false,
  frequency: "monthly",
  notes: "",
  is_household: false,
};

const CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((value) => ({
  value,
  label: categoryLabel(value),
}));

const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));
const METHOD_OPTIONS = PAYMENT_METHODS.map((method) => ({ value: method, label: method }));
const FREQUENCY_OPTIONS = FREQUENCIES.map((f) => ({ value: f.value, label: f.label }));

function toForm(entry: ExpenseEntry): ExpenseForm {
  return {
    name: entry.name,
    category: entry.category,
    scope: entry.scope,
    amount: String(entry.amount),
    spent_on: entry.spent_on,
    payment_method: entry.payment_method,
    is_recurring: entry.is_recurring,
    frequency: entry.frequency,
    notes: entry.notes ?? "",
    is_household: entry.is_household,
  };
}

export function ExpenseDialog({
  open,
  onOpenChange,
  entry,
  onSaved,
  household = false,
  initialDate,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  entry: ExpenseEntry | null;
  onSaved: () => void;
  household?: boolean;
  initialDate?: string;
}) {
  const [form, setForm] = useState<ExpenseForm>(EMPTY_FORM);
  const insert = useInsertRow("expense_entries", "expense_entries");
  const update = useUpdateRow("expense_entries", "expense_entries");

  useEffect(() => {
    if (open) setForm(entry ? toForm(entry) : { ...EMPTY_FORM, spent_on: initialDate ?? todayISO(), is_household: household });
  }, [open, entry, household, initialDate]);

  function set<K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the expense a name.");
      return;
    }

    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) { toast.error("Enter an amount greater than zero."); return; }
    const values = {
      is_household: form.is_household,
      name: form.name.trim(),
      category: form.category,
      scope: form.is_household ? "personal" as Scope : form.scope as Scope,
      amount: Number(form.amount) || 0,
      spent_on: form.spent_on || todayISO(),
      payment_method: form.payment_method,
      is_recurring: form.is_recurring,
      frequency: form.frequency as Frequency,
      notes: form.notes.trim() || null,
    };

    if (entry) {
      update.mutate(
        { id: entry.id, values },
        {
          onSuccess: () => {
            toast.success("Expense updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Expense added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit expense" : "New expense"}</DialogTitle>
          <DialogDescription>Record what left your account and where it went.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Expense"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Rent for the shop"
            className="sm:col-span-2"
          />
          <SelectField
            label="Category"
            value={form.category}
            onChange={(value) => set("category", value)}
            options={CATEGORY_OPTIONS}
          />
          <SelectField
            label="Scope"
            value={form.scope}
            onChange={(value) => set("scope", value)}
            options={SCOPE_OPTIONS}
          />
          <NumberField
            label="Amount (UGX)"
            value={form.amount}
            onChange={(value) => set("amount", value)}
            placeholder="0"
          />
          <DateField
            label="Spent on"
            value={form.spent_on}
            onChange={(value) => set("spent_on", value)}
          />
          <SelectField
            label="Method"
            value={form.payment_method}
            onChange={(value) => set("payment_method", value)}
            options={METHOD_OPTIONS}
          />
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
            <span className="text-sm">Repeats regularly</span>
            <Switch
              checked={form.is_recurring}
              onCheckedChange={(checked) => set("is_recurring", checked)}
            />
          </div>
          {form.is_recurring ? (
            <SelectField
              label="How often"
              value={form.frequency}
              onChange={(value) => set("frequency", value)}
              options={FREQUENCY_OPTIONS}
            />
          ) : null}
          <label className="flex items-center justify-between gap-3 rounded-md border border-border p-3 sm:col-span-2"><span className="text-sm">Household pot purchase (personal)</span><Switch aria-label="Household pot purchase" checked={form.is_household} onCheckedChange={value => set("is_household", value)} /></label>
          <TextareaField
            label="Notes"
            value={form.notes}
            onChange={(value) => set("notes", value)}
            className="sm:col-span-2"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={busy}>
            {entry ? "Save changes" : "Add expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
