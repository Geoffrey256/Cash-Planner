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

export const Route = createFileRoute("/cash-out")({
  head: () => ({
    meta: [
      { title: "Cash out — Cash Flow Compass" },
      {
        name: "description",
        content: "Record every expense by category, scope, amount and date, personal or business.",
      },
      { property: "og:title", content: "Cash out — Cash Flow Compass" },
      {
        property: "og:description",
        content: "Record every expense by category, scope, amount and date, personal or business.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CashOutPage,
});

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
  };
}

function CashOutPage() {
  const { scope } = useScopeFilter();
  const { data: entries = [], isPending } = useQuery(expenseEntriesOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseEntry | null>(null);

  const visible = entries.filter((entry) => matchesScope(scope, entry.scope));

  const thisMonth = monthKey(new Date());
  const spentThisMonth = visible
    .filter((entry) => monthKey(entry.spent_on) === thisMonth)
    .reduce((total, entry) => total + Number(entry.amount), 0);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Cash out"
        description="Every expense, categorised so you can see where the money actually goes."
        action={
          <div className="flex items-center gap-3">
            <ScopeSwitch />
            <Button type="button" onClick={openNew}>
              <Plus className="size-4" />
              Add expense
            </Button>
          </div>
        }
      />

      <div className="mt-6 rounded-lg border border-border bg-card p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Spent this month
        </p>
        <p className="num mt-1 text-3xl text-expense">{formatUGX(spentThisMonth)}</p>
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading expenses…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No expenses recorded yet"
            description="Add what you spent — rent, transport, supplies, salaries — and pick its category."
            action={
              <Button type="button" onClick={openNew}>
                <Plus className="size-4" />
                Add expense
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Spent</TableHead>
                  <TableHead>Expense</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Repeats</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(entry.spent_on)}</TableCell>
                    <TableCell className="font-medium">{entry.name}</TableCell>
                    <TableCell>{categoryLabel(entry.category)}</TableCell>
                    <TableCell className="capitalize">{entry.scope}</TableCell>
                    <TableCell>
                      {entry.is_recurring ? frequencyLabel(entry.frequency) : "One-off"}
                    </TableCell>
                    <TableCell className="num text-right text-expense">
                      {formatUGX(entry.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${entry.name}`}
                          onClick={() => {
                            setEditing(entry);
                            setOpen(true);
                          }}
                        >
                          <Plus className="size-4 rotate-45 text-muted-foreground" />
                        </Button>
                        <DeleteEntry entry={entry} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ExpenseDialog
        open={open}
        onOpenChange={setOpen}
        entry={editing}
        onSaved={() => {
          setOpen(false);
          setEditing(null);
        }}
      />
    </>
  );
}

function DeleteEntry({ entry }: { entry: ExpenseEntry }) {
  const remove = useDeleteRow("expense_entries", "expense_entries");

  return (
    <DeleteButton
      label={`the ${entry.name} expense`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(entry.id, {
          onSuccess: () => toast.success("Expense removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function ExpenseDialog({
  open,
  onOpenChange,
  entry,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  entry: ExpenseEntry | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ExpenseForm>(EMPTY_FORM);
  const insert = useInsertRow("expense_entries", "expense_entries");
  const update = useUpdateRow("expense_entries", "expense_entries");

  useEffect(() => {
    if (open) setForm(entry ? toForm(entry) : EMPTY_FORM);
  }, [open, entry]);

  function set<K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the expense a name.");
      return;
    }

    const values = {
      name: form.name.trim(),
      category: form.category,
      scope: form.scope as Scope,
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
