import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { HandCoins, Pencil, Plus } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDeleteRow, useInsertRow, useUpdateRow } from "@/lib/mutations";
import { validateRepayment } from "@/lib/repayment";
import { debtsOptions, type Debt } from "@/lib/queries";
import { formatDate, formatUGX, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import { SCOPES, type Scope } from "@/lib/taxonomy";

export const Route = createFileRoute("/debts")({
  head: () => ({
    meta: [
      { title: "Debts & credits — Cash Flow Compass" },
      {
        name: "description",
        content:
          "Keep money you owe and money owed to you in one place, with balances, interest and due dates.",
      },
      { property: "og:title", content: "Debts & credits — Cash Flow Compass" },
      {
        property: "og:description",
        content:
          "Keep money you owe and money owed to you in one place, with balances, interest and due dates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DebtsPage,
});

const DIRECTIONS = [
  { value: "i_owe", label: "I owe" },
  { value: "owed_to_me", label: "Owed to me" },
];

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "paid", label: "Paid" },
  { value: "restructured", label: "Restructured" },
];

const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));

type DebtForm = {
  name: string;
  direction: string;
  counterparty: string;
  principal: string;
  balance: string;
  interest_rate_percent: string;
  due_on: string;
  status: string;
  scope: string;
  notes: string;
};

const EMPTY_FORM: DebtForm = {
  name: "",
  direction: "i_owe",
  counterparty: "",
  principal: "",
  balance: "",
  interest_rate_percent: "0",
  due_on: "",
  status: "active",
  scope: "personal",
  notes: "",
};

function toForm(debt: Debt): DebtForm {
  return {
    name: debt.name,
    direction: debt.direction,
    counterparty: debt.counterparty,
    principal: String(debt.principal),
    balance: String(debt.balance),
    interest_rate_percent: String(debt.interest_rate_percent),
    due_on: debt.due_on ?? "",
    status: debt.status,
    scope: debt.scope,
    notes: debt.notes ?? "",
  };
}

function directionLabel(value: string): string {
  return DIRECTIONS.find((d) => d.value === value)?.label ?? value;
}

function statusLabel(value: string): string {
  return STATUSES.find((s) => s.value === value)?.label ?? value;
}

function DebtsPage() {
  const { scope } = useScopeFilter();
  const { data: debts = [], isPending } = useQuery(debtsOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [paying, setPaying] = useState<Debt | null>(null);

  const visible = debts.filter((debt) => matchesScope(scope, debt.scope));

  const owed = visible
    .filter((debt) => debt.direction === "i_owe")
    .reduce((total, debt) => total + Number(debt.balance), 0);
  const receivable = visible
    .filter((debt) => debt.direction === "owed_to_me")
    .reduce((total, debt) => total + Number(debt.balance), 0);

  return (
    <>
      <PageHeader
        title="Debts & credits"
        description="Money you owe and money owed to you, with the balance still standing."
        action={
          <div className="flex items-center gap-3">
            <ScopeSwitch />
            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add entry
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="You owe" value={formatUGX(owed)} tone="expense" />
        <SummaryCard label="Owed to you" value={formatUGX(receivable)} tone="income" />
        <SummaryCard
          label="Net position"
          value={`${receivable - owed >= 0 ? "+" : "−"}${formatUGX(Math.abs(receivable - owed))}`}
          tone={receivable - owed >= 0 ? "income" : "expense"}
        />
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading debts…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No debts or credits yet"
            description="Add a loan you are repaying, or money a client still owes you, and keep the balance current."
            action={
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setOpen(true);
                }}
              >
                <Plus className="size-4" />
                Add entry
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Entry</TableHead>
                  <TableHead>Counterparty</TableHead>
                  <TableHead>Direction</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((debt) => (
                  <TableRow key={debt.id}>
                    <TableCell className="font-medium">{debt.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {debt.counterparty || "—"}
                    </TableCell>
                    <TableCell>{directionLabel(debt.direction)}</TableCell>
                    <TableCell className="capitalize">{debt.scope}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(debt.due_on)}</TableCell>
                    <TableCell className="num text-right">{formatUGX(debt.principal)}</TableCell>
                    <TableCell className="num text-right">{formatUGX(debt.balance)}</TableCell>
                    <TableCell>{statusLabel(debt.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Record a payment on ${debt.name}`}
                          onClick={() => setPaying(debt)}
                        >
                          <HandCoins className="size-4 text-muted-foreground" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${debt.name}`}
                          onClick={() => {
                            setEditing(debt);
                            setOpen(true);
                          }}
                        >
                          <Pencil className="size-4 text-muted-foreground" />
                        </Button>
                        <DeleteDebt debt={debt} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <DebtDialog
        open={open}
        onOpenChange={setOpen}
        debt={editing}
        onSaved={() => {
          setOpen(false);
          setEditing(null);
        }}
      />

      <PaymentDialog debt={paying} onClosed={() => setPaying(null)} />
    </>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "income" | "expense";
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={`num mt-1 text-2xl ${
          tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function DeleteDebt({ debt }: { debt: Debt }) {
  const remove = useDeleteRow("debts", "debts");

  return (
    <DeleteButton
      label={`the ${debt.name} entry`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(debt.id, {
          onSuccess: () => toast.success("Entry removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function DebtDialog({
  open,
  onOpenChange,
  debt,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  debt: Debt | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<DebtForm>(EMPTY_FORM);
  const insert = useInsertRow("debts", "debts");
  const update = useUpdateRow("debts", "debts");

  useEffect(() => {
    if (open) setForm(debt ? toForm(debt) : EMPTY_FORM);
  }, [open, debt]);

  function set<K extends keyof DebtForm>(key: K, value: DebtForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the entry a name.");
      return;
    }

    const principal = Number(form.principal) || 0;
    const values = {
      name: form.name.trim(),
      direction: form.direction as Debt["direction"],
      counterparty: form.counterparty.trim(),
      principal,
      balance: form.balance === "" ? principal : Number(form.balance) || 0,
      interest_rate_percent: Number(form.interest_rate_percent) || 0,
      due_on: form.due_on || null,
      status: form.status as Debt["status"],
      scope: form.scope as Scope,
      notes: form.notes.trim() || null,
    };

    if (debt) {
      update.mutate(
        { id: debt.id, values },
        {
          onSuccess: () => {
            toast.success("Entry updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Entry added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{debt ? "Edit entry" : "New debt or credit"}</DialogTitle>
          <DialogDescription>
            Say whether you owe the money or someone owes it to you, and how much is left.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Entry"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Development loan"
            className="sm:col-span-2"
          />
          <SelectField
            label="Direction"
            value={form.direction}
            onChange={(value) => set("direction", value)}
            options={DIRECTIONS}
          />
          <TextField
            label="Counterparty"
            value={form.counterparty}
            onChange={(value) => set("counterparty", value)}
            placeholder="Who is on the other side"
          />
          <NumberField
            label="Principal (UGX)"
            value={form.principal}
            onChange={(value) => set("principal", value)}
            placeholder="0"
          />
          <NumberField
            label="Balance left (UGX)"
            value={form.balance}
            onChange={(value) => set("balance", value)}
            placeholder="Defaults to the principal"
          />
          <NumberField
            label="Interest rate (%)"
            value={form.interest_rate_percent}
            onChange={(value) => set("interest_rate_percent", value)}
            placeholder="0"
          />
          <DateField label="Due on" value={form.due_on} onChange={(value) => set("due_on", value)} />
          <SelectField
            label="Status"
            value={form.status}
            onChange={(value) => set("status", value)}
            options={STATUSES}
          />
          <SelectField
            label="Scope"
            value={form.scope}
            onChange={(value) => set("scope", value)}
            options={SCOPE_OPTIONS}
          />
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
            {debt ? "Save changes" : "Add entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentDialog({ debt, onClosed }: { debt: Debt | null; onClosed: () => void }) {
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(todayISO());
  const [note, setNote] = useState("");

  const insertPayment = useInsertRow("debt_payments", "debt_payments");

  useEffect(() => {
    if (debt) {
      setAmount("");
      setPaidOn(todayISO());
      setNote("");
    }
  }, [debt]);

  async function submit() {
    if (!debt) return;

    const value = Number(amount);
    try {
      validateRepayment(value, Number(debt.balance));
      await insertPayment.mutateAsync({
        debt_id: debt.id,
        amount: value,
        paid_on: paidOn || todayISO(),
        note: note.trim() || null,
      });

      toast.success("Payment recorded.");
      onClosed();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The payment didn't save.");
    }
  }

  return (
    <Dialog open={debt !== null} onOpenChange={(value) => (value ? null : onClosed())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record a payment</DialogTitle>
          <DialogDescription>
            {debt
              ? `Against ${debt.name}. The balance left drops by what you record here.`
              : "Against this entry."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Amount paid (UGX)"
            value={amount}
            onChange={setAmount}
            placeholder="0"
          />
          <DateField label="Paid on" value={paidOn} onChange={setPaidOn} />
          <TextField
            label="Note"
            value={note}
            onChange={setNote}
            placeholder="Partial repayment, cheque number…"
            className="sm:col-span-2"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClosed}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={insertPayment.isPending}
          >
            Record payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
