import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { PageHeader, ScopeSwitch } from "@/components/app-shell";
import { useScopeFilter } from "@/components/scope-context";
import { DateField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { incomeStreamsOptions, incomePaymentsOptions, expenseEntriesOptions, debtsOptions, debtPaymentsOptions, cashPlansOptions, householdFundingOptions } from "@/lib/queries";
import { buildReport } from "@/lib/finance-report";
import { reportCSV, reportPDF, deliverFile } from "@/lib/report-download";
import { formatUGX, todayISO } from "@/lib/format";
export const Route = createFileRoute("/reports")({
  validateSearch: z.object({ start: z.string().optional(), end: z.string().optional() }),
  head: () => ({ meta: [{ title: "Period reports — Cash Flow Compass" }, { name: "description", content: "Compare actual cash inflows and outflows, household spending and plans for any period. Download CSV and PDF reports." }, { property: "og:title", content: "Period reports — Cash Flow Compass" }, { property: "og:description", content: "Choose a period and download your cash-flow and household report." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ReportsPage,
});
function ReportsPage() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const today = todayISO(); const start = search.start ?? `${today.slice(0, 7)}-01`; const end = search.end ?? today;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end) && start <= end;
  const { scope } = useScopeFilter();
  const streams = useQuery(incomeStreamsOptions); const payments = useQuery(incomePaymentsOptions); const expenses = useQuery(expenseEntriesOptions); const debts = useQuery(debtsOptions); const repayments = useQuery(debtPaymentsOptions); const plans = useQuery(cashPlansOptions); const funding = useQuery(householdFundingOptions);
  const ready = valid && [streams, payments, expenses, debts, repayments, plans, funding].every(q => q.isSuccess);
  const report = buildReport({ start, end, scope, streams: streams.data ?? [], payments: payments.data ?? [], expenses: expenses.data ?? [], debts: debts.data ?? [], repayments: repayments.data ?? [], plans: plans.data ?? [], funding: funding.data ?? [] });
  const [pdf, setPDF] = useState<{ key: string; blob: Blob } | null>(null);
  const key = JSON.stringify([start, end, scope, streams.dataUpdatedAt, payments.dataUpdatedAt, expenses.dataUpdatedAt, debts.dataUpdatedAt, repayments.dataUpdatedAt, plans.dataUpdatedAt, funding.dataUpdatedAt]);
  useEffect(() => { let cancelled = false; if (ready) reportPDF(report, start, end, scope).then(blob => { if (!cancelled) setPDF({ key, blob }); }).catch(() => { if (!cancelled) toast.error("Could not prepare the PDF. Please try again."); }); return () => { cancelled = true; }; }, [key, ready]);
  async function download(kind: "csv" | "pdf") { try { const blob = kind === "csv" ? reportCSV(report, start, end, scope) : pdf?.key === key ? pdf.blob : null; if (blob) await deliverFile(blob, `cash-flow-${scope}-${start}-to-${end}.${kind}`); } catch { toast.error("The download could not be saved. Try again."); } }
  return <>
    <PageHeader title="Period reports" description="Harmonise recorded money in and out, with household balances and planning totals in one place." action={<ScopeSwitch />} />
    <div className="mt-6 grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-2"><DateField label="From" value={start} onChange={value => navigate({ search: prev => ({ ...prev, start: value }) })} /><DateField label="To" value={end} onChange={value => navigate({ search: prev => ({ ...prev, end: value }) })} /><div className="flex flex-wrap gap-2 sm:col-span-2"><Button variant="outline" disabled={!ready} onClick={() => download("csv")}>Download CSV</Button><Button disabled={!ready || pdf?.key !== key} onClick={() => download("pdf")}>{ready && pdf?.key !== key ? "Preparing PDF…" : "Download PDF"}</Button></div></div>
    {!valid ? <p role="alert" className="mt-4 text-expense">Choose valid dates with From no later than To.</p> : !ready ? <p className="mt-6">Loading complete report records…</p> : <>
    <div className="mt-6 grid gap-4 sm:grid-cols-3">{[["Actual inflow", report.inflow], ["Actual outflow", report.outflow], ["Net cash flow", report.net]].map(([label, value]) => <div key={String(label)} className="rounded-lg border bg-card p-5"><p className="text-xs uppercase text-muted-foreground">{label}</p><p className="num mt-2 text-2xl">{formatUGX(Number(value))}</p></div>)}</div>
    <div role="status" className="mt-4 rounded-lg border bg-secondary p-5"><p className="font-medium">{report.net < 0 ? `Recorded outflows exceed inflows by ${formatUGX(-report.net)}.` : `Recorded inflows cover outflows with ${formatUGX(report.net)} remaining.`}</p><p className="mt-2 text-sm text-muted-foreground">This is period net cash flow, not a bank balance. Reduce discretionary spending or plan additional income when outflows exceed inflows.</p></div>
    <div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-lg border bg-card p-5"><h2 className="display text-xl">Household reconciliation</h2><p className="mt-3">Opening pot: {formatUGX(report.openingPot)}</p><p>Money left at home: {formatUGX(report.funding.reduce((n, f) => n + Number(f.amount), 0))}</p><p>Actual household purchases: {formatUGX(report.lines.filter(l => l.kind === "Household purchase").reduce((n, l) => n + l.outflow, 0))}</p><p className="mt-2 font-medium">Closing pot: {formatUGX(report.closingPot)}</p></div><div className="rounded-lg border bg-card p-5"><h2 className="display text-xl">Plans overlapping this period</h2><p className="mt-3">Full-horizon inflow targets: {formatUGX(report.plannedIn)}</p><p>Full-horizon outflow targets: {formatUGX(report.plannedOut)}</p><p className="mt-3 text-sm text-muted-foreground">Targets cover entire plan horizons, not just these dates. They are not prorated or added to actual cash flow.</p></div></div>
    <h2 className="display mt-8 text-xl">Actual cash movements</h2><div className="mt-3 overflow-x-auto rounded-lg border bg-card"><table className="w-full text-left text-sm"><thead><tr className="border-b">{["Date", "Description", "Type", "Inflow (UGX)", "Outflow (UGX)"].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{report.lines.map((l, i) => <tr key={i} className="border-b"><td className="whitespace-nowrap p-3">{l.date}</td><td className="p-3">{l.name}</td><td className="p-3">{l.kind}</td><td className="num p-3">{formatUGX(l.inflow)}</td><td className="num p-3">{formatUGX(l.outflow)}</td></tr>)}</tbody></table>{!report.lines.length && <p className="p-5 text-muted-foreground">No recorded cash movements for this period.</p>}</div>
    <p className="mt-4 text-sm text-muted-foreground">Cash flow includes received income, expenses and debt repayments only. Household funding and plan progress are not additional cash movements. Investment/project snapshots and loan principal have no dated cash movements; record actual transactions in Cash in or Cash out once.</p>
    </>}
  </>;
}
