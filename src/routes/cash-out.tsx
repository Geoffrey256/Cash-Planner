import { ExpenseDialog } from "@/components/expense-dialog";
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

