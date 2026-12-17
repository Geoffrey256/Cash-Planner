import { useState } from "react";
import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { DateField, NumberField, TextareaField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/delete-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { householdFundingOptions, expenseEntriesOptions, type HouseholdFunding, type ExpenseEntry } from "@/lib/queries";
import { useInsertRow, useUpdateRow, useDeleteRow } from "@/lib/mutations";
import { householdBalance } from "@/lib/finance-report";
import { formatDate, formatUGX, todayISO } from "@/lib/format";
import { ExpenseDialog } from "@/components/expense-dialog";

export const Route = createFileRoute("/household")({
  validateSearch: z.object({ day: z.string().optional() }),
  head: () => ({ meta: [{ title: "Household — Cash Flow Compass" }, { name: "description", content: "Track daily money left at home, actual family purchases and unused money carried forward." }, { property: "og:title", content: "Household — Cash Flow Compass" }, { property: "og:description", content: "Track your daily household pot and family spending." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: HouseholdPage,
});
function HouseholdPage() {
  const fundingQuery = useQuery(householdFundingOptions);
  const expensesQuery = useQuery(expenseEntriesOptions);
  const funding = fundingQuery.data ?? [];
  const expenses = expensesQuery.data ?? [];
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const date = search.day ?? todayISO();
  const setDate = (day: string) => navigate({ search: prev => ({ ...prev, day }) });
  const [fundOpen, setFundOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [editingFund, setEditingFund] = useState<HouseholdFunding | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const opening = householdBalance(funding, expenses, date, false);
  const added = funding.filter(f => f.funded_on === date).reduce((n, f) => n + Number(f.amount), 0);
  const purchases = expenses.filter(e => e.is_household && e.spent_on === date);
  const spent = purchases.reduce((n, e) => n + Number(e.amount), 0);
  const closing = opening + added - spent;
  return <>
    <PageHeader title="Household" description="Money left at home is a transfer. Only actual purchases count as spending, once." action={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setEditingFund(null); setFundOpen(true); }}>Leave money at home</Button><Button onClick={() => { setEditingExpense(null); setPurchaseOpen(true); }}>Record household purchase</Button></div>} />
    <div className="mt-6 max-w-xs"><DateField label="Household day" value={date} onChange={setDate} /></div>
    {fundingQuery.isPending || expensesQuery.isPending ? <p className="mt-6">Loading household records…</p> : <>
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Carried forward", opening], ["Left at home today", added], ["Purchases today", spent], ["Carry to next day", closing]].map(([label, value]) => <div key={String(label)} className="rounded-lg border bg-card p-5"><p className="text-xs uppercase text-muted-foreground">{label}</p><p className="num mt-2 text-2xl">{formatUGX(Number(value))}</p></div>)}</div>
    {closing < 0 && <p role="status" className="mt-4 text-expense">Purchases exceed recorded household funding by {formatUGX(-closing)}. Record any missing funding or correct the purchases.</p>}
    <p className="mt-4 text-sm text-muted-foreground">Unused money rolls forward automatically. Household purchases also appear in Cash out; do not enter them twice.</p>
    <h2 className="display mt-8 text-xl">Money left at home</h2>
    <div className="mt-3 space-y-2">{funding.filter(f => f.funded_on === date).map(f => <div key={f.id} className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4"><div className="min-w-0"><p className="num">{formatUGX(f.amount)}</p><p className="text-sm text-muted-foreground">{f.notes || formatDate(f.funded_on)}</p></div><div className="flex shrink-0 gap-1"><Button variant="outline" onClick={() => { setEditingFund(f); setFundOpen(true); }} aria-label={`Edit funding ${f.id}`}>Edit</Button><RemoveFunding funding={f} /></div></div>)}{!funding.some(f => f.funded_on === date) && <p className="text-sm text-muted-foreground">No money left at home recorded for this day.</p>}</div>
    <h2 className="display mt-8 text-xl">Family purchases</h2>
    <div className="mt-3 space-y-2">{purchases.map(e => <div key={e.id} className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4"><div className="min-w-0"><p>{e.name}</p><p className="num text-expense">{formatUGX(e.amount)}</p></div><div className="flex shrink-0 gap-1"><Button variant="outline" aria-label={`Edit ${e.name}`} onClick={() => { setEditingExpense(e); setPurchaseOpen(true); }}>Edit</Button><RemovePurchase entry={e} /></div></div>)}{!purchases.length && <p className="text-sm text-muted-foreground">No household purchases recorded for this day.</p>}</div>
    </>}
    <FundingDialog key={`${fundOpen}-${editingFund?.id}`} open={fundOpen} onOpenChange={setFundOpen} funding={editingFund} date={date} />
    <ExpenseDialog open={purchaseOpen} onOpenChange={setPurchaseOpen} entry={editingExpense} household initialDate={date} onSaved={() => setPurchaseOpen(false)} />
  </>;
}
function RemoveFunding({ funding }: { funding: HouseholdFunding }) {
  const remove = useDeleteRow("household_funding", "household_funding");
  return <DeleteButton label={`household funding of ${formatUGX(funding.amount)}`} disabled={remove.isPending} onDelete={() => remove.mutate(funding.id, { onError: e => toast.error(e.message) })} />;
}
function RemovePurchase({ entry }: { entry: ExpenseEntry }) {
  const remove = useDeleteRow("expense_entries", "expense_entries");
  return <DeleteButton label={`the ${entry.name} purchase`} disabled={remove.isPending} onDelete={() => remove.mutate(entry.id, { onError: e => toast.error(e.message) })} />;
}
function FundingDialog({ open, onOpenChange, funding, date }: { open: boolean; onOpenChange: (v: boolean) => void; funding: HouseholdFunding | null; date: string }) {
  const [amount, setAmount] = useState(funding ? String(funding.amount) : "");
  const [fundedOn, setFundedOn] = useState(funding?.funded_on ?? date);
  const [notes, setNotes] = useState(funding?.notes ?? "");
  const insert = useInsertRow("household_funding", "household_funding");
  const update = useUpdateRow("household_funding", "household_funding");
  function save() {
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 || !fundedOn) { toast.error("Enter a positive amount and a date."); return; }
    const values = { amount: Number(amount), funded_on: fundedOn, notes: notes.trim() || null };
    const callbacks = { onSuccess: () => { toast.success("Household funding saved."); onOpenChange(false); }, onError: (e: Error) => toast.error(e.message) };
    if (funding) update.mutate({ id: funding.id, values }, callbacks); else insert.mutate(values, callbacks);
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{funding ? "Edit household funding" : "Leave money at home"}</DialogTitle><DialogDescription>This moves money into your household pot, not into expense totals.</DialogDescription></DialogHeader><NumberField label="Amount (UGX)" value={amount} onChange={setAmount} /><DateField label="Left on" value={fundedOn} onChange={setFundedOn} /><TextareaField label="Notes" value={notes} onChange={setNotes} /><DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={save} disabled={insert.isPending || update.isPending}>Save household funding</Button></DialogFooter></DialogContent></Dialog>;
}
