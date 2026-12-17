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
import { cashPlansOptions, type CashPlan } from "@/lib/queries";
import { HORIZONS, planEnd, horizonLabel } from "@/lib/planning";
import { formatDate, formatUGX, monthKey, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  SCOPES,
  categoryLabel,
  type Scope,
} from "@/lib/taxonomy";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "Cash plans — Cash Flow Compass" },
      {
        name: "description",
        content:
          "Plan the money you expect in and out, then mark what actually happened against each plan.",
      },
      { property: "og:title", content: "Cash plans — Cash Flow Compass" },
      {
        property: "og:description",
        content:
          "Plan the money you expect in and out, then mark what actually happened against each plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CashPlansPage,
});

const DIRECTIONS = [
  { value: "in", label: "Coming in" },
  { value: "out", label: "Going out" },
];

const STATUSES = [
  { value: "planned", label: "Planned" },
  { value: "on_track", label: "On track" },
  { value: "done", label: "Done" },
  { value: "missed", label: "Missed" },
];

const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));

const IN_CATEGORY_OPTIONS = INCOME_CATEGORIES.map((value) => ({
  value,
  label: categoryLabel(value),
}));

const OUT_CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((value) => ({
  value,
  label: categoryLabel(value),
}));

type PlanForm = {
  name: string;
  direction: string;
  category: string;
  scope: string;
  planned_amount: string;
  actual_amount: string;
  planned_on: string;
  status: string;
  notes: string;
  horizon: string;
  years: string;
  ends_on: string;
};

const EMPTY_FORM: PlanForm = {
  name: "",
  direction: "in",
  category: "salary",
  scope: "personal",
  planned_amount: "",
  actual_amount: "",
  planned_on: todayISO(),
  status: "planned",
  notes: "",
  horizon: "1",
  years: "10",
  ends_on: "",
};

function toForm(plan: CashPlan): PlanForm {
  return {
    name: plan.name,
    direction: plan.direction,
    category: plan.category,
    scope: plan.scope,
    planned_amount: String(plan.planned_amount),
    actual_amount: String(plan.actual_amount),
    planned_on: plan.planned_on ?? "",
    status: plan.status,
    notes: plan.notes ?? "",
    horizon: plan.ends_on && plan.planned_on && plan.ends_on !== planEnd(plan.planned_on, plan.horizon_months) ? "dates" : HORIZONS.some(h => h.value === String(plan.horizon_months)) ? String(plan.horizon_months) : "custom",
    years: String(plan.horizon_months / 12),
    ends_on: plan.ends_on ?? "",
  };
}

function statusLabel(value: string): string {
  return STATUSES.find((s) => s.value === value)?.label ?? value;
}

function CashPlansPage() {
  const { scope } = useScopeFilter();
  const { data: plans = [], isPending } = useQuery(cashPlansOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CashPlan | null>(null);

  const visible = plans.filter((plan) => matchesScope(scope, plan.scope));

  const monthPlans = visible;

  const plannedIn = monthPlans
    .filter((plan) => plan.direction === "in")
    .reduce((total, plan) => total + Number(plan.planned_amount), 0);
  const plannedOut = monthPlans
    .filter((plan) => plan.direction === "out")
    .reduce((total, plan) => total + Number(plan.planned_amount), 0);
  const actual = monthPlans.reduce((total, plan) => total + Number(plan.actual_amount), 0);

  return (
    <>
      <PageHeader
        title="Cash plans"
        description="Monthly to 100 years and beyond. Each amount is the total for its full planning horizon."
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
              Add plan
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Full-horizon planned in" value={formatUGX(plannedIn)} tone="income" />
        <SummaryCard label="Full-horizon planned out" value={formatUGX(plannedOut)} tone="expense" />
        <SummaryCard label="Plan progress recorded" value={formatUGX(actual)} />
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading plans…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No cash plans yet"
            description="Write down the money you expect and the money you mean to spend, then mark each one done or missed."
            action={
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setOpen(true);
                }}
              >
                <Plus className="size-4" />
                Add plan
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead>
                  <TableHead>Direction</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Planned for</TableHead>
                  <TableHead className="text-right">Planned</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((plan) => (
                  <TableRow key={plan.id}>
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell>{plan.direction === "in" ? "Coming in" : "Going out"}</TableCell>
                    <TableCell>{categoryLabel(plan.category)}</TableCell>
                    <TableCell className="capitalize">{plan.scope}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(plan.planned_on)}<br /><span className="text-xs text-muted-foreground">{horizonLabel(plan.horizon_months)} · to {formatDate(plan.ends_on)}</span>
                    </TableCell>
                    <TableCell className="num text-right">
                      {formatUGX(plan.planned_amount)}
                    </TableCell>
                    <TableCell className="num text-right">{formatUGX(plan.actual_amount)}</TableCell>
                    <TableCell>{statusLabel(plan.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${plan.name}`}
                          onClick={() => {
                            setEditing(plan);
                            setOpen(true);
                          }}
                        >
                          <Pencil className="size-4 text-muted-foreground" />
                        </Button>
                        <DeletePlan plan={plan} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <PlanDialog
        open={open}
        onOpenChange={setOpen}
        plan={editing}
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

function DeletePlan({ plan }: { plan: CashPlan }) {
  const remove = useDeleteRow("cash_plans", "cash_plans");

  return (
    <DeleteButton
      label={`the ${plan.name} plan`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(plan.id, {
          onSuccess: () => toast.success("Plan removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function PlanDialog({
  open,
  onOpenChange,
  plan,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  plan: CashPlan | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM);
  const insert = useInsertRow("cash_plans", "cash_plans");
  const update = useUpdateRow("cash_plans", "cash_plans");

  useEffect(() => {
    if (open) setForm(plan ? toForm(plan) : EMPTY_FORM);
  }, [open, plan]);

  function set<K extends keyof PlanForm>(key: K, value: PlanForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeDirection(value: string) {
    setForm((current) => ({
      ...current,
      direction: value,
      category: value === "in" ? "salary" : "utilities",
    }));
  }

  const busy = insert.isPending || update.isPending;
  const categoryOptions = form.direction === "in" ? IN_CATEGORY_OPTIONS : OUT_CATEGORY_OPTIONS;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the plan a name.");
      return;
    }

    const months = form.horizon === "dates" ? Math.max(1, Math.ceil((Date.parse(form.ends_on) - Date.parse(form.planned_on) + 86400000) / (86400000 * 30.4375))) : form.horizon === "custom" ? Number(form.years) * 12 : Number(form.horizon);
    let endsOn: string;
    try { endsOn = planEnd(form.planned_on, months); } catch (error) { toast.error(error instanceof Error ? error.message : "Invalid planning duration."); return; }
    if (form.horizon === "custom" && !Number.isInteger(Number(form.years))) { toast.error("Enter a whole number of years."); return; }
    if (form.horizon === "dates") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.ends_on) || form.ends_on < form.planned_on) { toast.error("Choose an end date on or after the start date."); return; }
      endsOn = form.ends_on;
    }
    const values = {
      horizon_months: months,
      ends_on: endsOn,
      name: form.name.trim(),
      direction: form.direction as CashPlan["direction"],
      category: form.category,
      scope: form.scope as Scope,
      planned_amount: Number(form.planned_amount) || 0,
      actual_amount: Number(form.actual_amount) || 0,
      planned_on: form.planned_on || null,
      status: form.status as CashPlan["status"],
      notes: form.notes.trim() || null,
    };

    if (plan) {
      update.mutate(
        { id: plan.id, values },
        {
          onSuccess: () => {
            toast.success("Plan updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Plan added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{plan ? "Edit plan" : "New cash plan"}</DialogTitle>
          <DialogDescription>
            Enter total amounts for the entire horizon. Actual plan amounts are progress notes, not extra cash transactions.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Plan"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Pay supplier for stock"
            className="sm:col-span-2"
          />
          <SelectField
            label="Direction"
            value={form.direction}
            onChange={changeDirection}
            options={DIRECTIONS}
          />
          <SelectField
            label="Category"
            value={form.category}
            onChange={(value) => set("category", value)}
            options={categoryOptions}
          />
          <NumberField
            label="Planned amount (UGX)"
            value={form.planned_amount}
            onChange={(value) => set("planned_amount", value)}
            placeholder="0"
          />
          <NumberField
            label="Actual amount (UGX)"
            value={form.actual_amount}
            onChange={(value) => set("actual_amount", value)}
            placeholder="0"
          />
          <SelectField label="Planning horizon" value={form.horizon} onChange={value => set("horizon", value)} options={HORIZONS} />
          {form.horizon === "custom" ? <NumberField label="Number of years" value={form.years} min={1} onChange={value => set("years", value)} hint="Whole years, including more than 100." /> : null}
          {form.horizon === "dates" ? <DateField label="End date" value={form.ends_on} onChange={value => set("ends_on", value)} /> : null}
          <DateField
            label="Planned for"
            value={form.planned_on}
            onChange={(value) => set("planned_on", value)}
          />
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
            {plan ? "Save changes" : "Add plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
