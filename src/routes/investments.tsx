import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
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
import { investmentsOptions, type Investment } from "@/lib/queries";
import { formatDate, formatUGX, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import { INVESTMENT_TYPES, SCOPES, categoryLabel, type Scope } from "@/lib/taxonomy";

export const Route = createFileRoute("/investments")({
  head: () => ({
    meta: [
      { title: "Investments — Cash Flow Compass" },
      {
        name: "description",
        content: "Track what you have put in, what it is worth now, and how the two compare.",
      },
      { property: "og:title", content: "Investments — Cash Flow Compass" },
      {
        property: "og:description",
        content: "Track what you have put in, what it is worth now, and how the two compare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvestmentsPage,
});

type InvestmentForm = {
  name: string;
  type: string;
  scope: string;
  amount_invested: string;
  current_value: string;
  started_on: string;
  notes: string;
};

const EMPTY_FORM: InvestmentForm = {
  name: "",
  type: "land",
  scope: "personal",
  amount_invested: "",
  current_value: "",
  started_on: todayISO(),
  notes: "",
};

const TYPE_OPTIONS = INVESTMENT_TYPES.map((value) => ({ value, label: categoryLabel(value) }));
const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));

function toForm(investment: Investment): InvestmentForm {
  return {
    name: investment.name,
    type: investment.type,
    scope: investment.scope,
    amount_invested: String(investment.amount_invested),
    current_value: String(investment.current_value),
    started_on: investment.started_on ?? "",
    notes: investment.notes ?? "",
  };
}

function InvestmentsPage() {
  const { scope } = useScopeFilter();
  const { data: investments = [], isPending } = useQuery(investmentsOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Investment | null>(null);

  const visible = investments.filter((investment) => matchesScope(scope, investment.scope));

  const invested = visible.reduce((total, item) => total + Number(item.amount_invested), 0);
  const worth = visible.reduce((total, item) => total + Number(item.current_value), 0);
  const gain = worth - invested;

  return (
    <>
      <PageHeader
        title="Investments"
        description="What you have put in, what it is worth now, and the gap between the two."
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
              Add investment
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total invested" value={formatUGX(invested)} />
        <SummaryCard label="Worth now" value={formatUGX(worth)} />
        <SummaryCard
          label="Gain / loss"
          value={`${gain >= 0 ? "+" : "−"}${formatUGX(Math.abs(gain))}`}
          tone={gain >= 0 ? "income" : "expense"}
        />
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading investments…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No investments tracked yet"
            description="Add land, treasury bills, a SACCO share, business equity — anything you have put money into."
            action={
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setOpen(true);
                }}
              >
                <Plus className="size-4" />
                Add investment
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Investment</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead className="text-right">Invested</TableHead>
                  <TableHead className="text-right">Worth now</TableHead>
                  <TableHead className="text-right">Gain / loss</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((investment) => {
                  const diff = Number(investment.current_value) - Number(investment.amount_invested);
                  return (
                    <TableRow key={investment.id}>
                      <TableCell className="font-medium">{investment.name}</TableCell>
                      <TableCell>{categoryLabel(investment.type)}</TableCell>
                      <TableCell className="capitalize">{investment.scope}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(investment.started_on)}
                      </TableCell>
                      <TableCell className="num text-right">
                        {formatUGX(investment.amount_invested)}
                      </TableCell>
                      <TableCell className="num text-right">
                        {formatUGX(investment.current_value)}
                      </TableCell>
                      <TableCell
                        className={`num text-right ${diff >= 0 ? "text-income" : "text-expense"}`}
                      >
                        {diff >= 0 ? "+" : "−"}
                        {formatUGX(Math.abs(diff))}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${investment.name}`}
                            onClick={() => {
                              setEditing(investment);
                              setOpen(true);
                            }}
                          >
                            <Pencil className="size-4 text-muted-foreground" />
                          </Button>
                          <DeleteInvestment investment={investment} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <InvestmentDialog
        open={open}
        onOpenChange={setOpen}
        investment={editing}
        onSaved={() => {
          setOpen(false);
          setEditing(null);
        }}
      />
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

function DeleteInvestment({ investment }: { investment: Investment }) {
  const remove = useDeleteRow("investments", "investments");

  return (
    <DeleteButton
      label={`the ${investment.name} investment`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(investment.id, {
          onSuccess: () => toast.success("Investment removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function InvestmentDialog({
  open,
  onOpenChange,
  investment,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  investment: Investment | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<InvestmentForm>(EMPTY_FORM);
  const insert = useInsertRow("investments", "investments");
  const update = useUpdateRow("investments", "investments");

  useEffect(() => {
    if (open) setForm(investment ? toForm(investment) : EMPTY_FORM);
  }, [open, investment]);

  function set<K extends keyof InvestmentForm>(key: K, value: InvestmentForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the investment a name.");
      return;
    }

    const values = {
      name: form.name.trim(),
      type: form.type,
      scope: form.scope as Scope,
      amount_invested: Number(form.amount_invested) || 0,
      current_value: Number(form.current_value) || 0,
      started_on: form.started_on || null,
      notes: form.notes.trim() || null,
    };

    if (investment) {
      update.mutate(
        { id: investment.id, values },
        {
          onSuccess: () => {
            toast.success("Investment updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Investment added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{investment ? "Edit investment" : "New investment"}</DialogTitle>
          <DialogDescription>
            Record what you put in and what it is worth today, so the gap stays visible.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Investment"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Plot at Nansana"
            className="sm:col-span-2"
          />
          <SelectField
            label="Type"
            value={form.type}
            onChange={(value) => set("type", value)}
            options={TYPE_OPTIONS}
          />
          <SelectField
            label="Scope"
            value={form.scope}
            onChange={(value) => set("scope", value)}
            options={SCOPE_OPTIONS}
          />
          <NumberField
            label="Amount invested (UGX)"
            value={form.amount_invested}
            onChange={(value) => set("amount_invested", value)}
            placeholder="0"
          />
          <NumberField
            label="Worth now (UGX)"
            value={form.current_value}
            onChange={(value) => set("current_value", value)}
            placeholder="0"
          />
          <DateField
            label="Started on"
            value={form.started_on}
            onChange={(value) => set("started_on", value)}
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
            {investment ? "Save changes" : "Add investment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
