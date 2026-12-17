import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { useDeleteRow, useInsertRow } from "@/lib/mutations";
import { incomePaymentsOptions, incomeStreamsOptions, type IncomePayment } from "@/lib/queries";
import { formatDate, formatUGX, monthKey, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import { PAYMENT_METHODS } from "@/lib/taxonomy";

export const Route = createFileRoute("/cash-in")({
  head: () => ({
    meta: [
      { title: "Cash in — Cash Flow Compass" },
      {
        name: "description",
        content: "Record every payment you actually received against the stream it belongs to.",
      },
      { property: "og:title", content: "Cash in — Cash Flow Compass" },
      {
        property: "og:description",
        content: "Record every payment you actually received against the stream it belongs to.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CashInPage,
});

type PaymentForm = {
  stream_id: string;
  amount: string;
  received_on: string;
  payment_method: string;
  note: string;
};

const EMPTY_FORM: PaymentForm = {
  stream_id: "",
  amount: "",
  received_on: todayISO(),
  payment_method: "Mobile money",
  note: "",
};

const METHOD_OPTIONS = PAYMENT_METHODS.map((method) => ({ value: method, label: method }));

function CashInPage() {
  const { scope } = useScopeFilter();
  const { data: payments = [], isPending } = useQuery(incomePaymentsOptions);
  const { data: streams = [] } = useQuery(incomeStreamsOptions);

  const [open, setOpen] = useState(false);

  const streamById = new Map(streams.map((stream) => [stream.id, stream]));
  const visible = payments.filter((payment) => {
    const stream = streamById.get(payment.stream_id);
    return stream ? matchesScope(scope, stream.scope) : scope === "all";
  });

  const thisMonth = monthKey(new Date());
  const receivedThisMonth = visible
    .filter((payment) => monthKey(payment.received_on) === thisMonth)
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const streamOptions = useMemo(
    () =>
      streams.map((stream) => ({
        value: stream.id,
        label: stream.source ? `${stream.name} — ${stream.source}` : stream.name,
      })),
    [streams],
  );

  return (
    <>
      <PageHeader
        title="Cash in"
        description="Money that actually arrived, matched to the stream it came from."
        action={
          <div className="flex items-center gap-3">
            <ScopeSwitch />
            <Button type="button" onClick={() => setOpen(true)} disabled={streams.length === 0}>
              <Plus className="size-4" />
              Record payment
            </Button>
          </div>
        }
      />

      <div className="mt-6 rounded-lg border border-border bg-card p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Received this month
        </p>
        <p className="num mt-1 text-3xl text-income">{formatUGX(receivedThisMonth)}</p>
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading payments…</p>
        ) : streams.length === 0 ? (
          <EmptyState
            title="Add an income stream first"
            description="Payments are recorded against a stream, so define where the money comes from before logging it."
            action={
              <Button type="button" asChild>
                <Link to="/income">Go to income streams</Link>
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No payments recorded yet"
            description="Log the first payment you received so expected income and actual income can be compared."
            action={
              <Button type="button" onClick={() => setOpen(true)}>
                <Plus className="size-4" />
                Record payment
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Received</TableHead>
                  <TableHead>Stream</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-16" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((payment) => {
                  const stream = streamById.get(payment.stream_id);
                  return (
                    <TableRow key={payment.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(payment.received_on)}
                      </TableCell>
                      <TableCell className="font-medium">{stream?.name ?? "Removed stream"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {payment.payment_method || "—"}
                      </TableCell>
                      <TableCell className="max-w-64 truncate text-muted-foreground">
                        {payment.note || "—"}
                      </TableCell>
                      <TableCell className="num text-right text-income">
                        {formatUGX(payment.amount)}
                      </TableCell>
                      <TableCell>
                        <DeletePayment payment={payment} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <PaymentDialog
        open={open}
        onOpenChange={setOpen}
        streamOptions={streamOptions}
        onSaved={() => setOpen(false)}
      />
    </>
  );
}

function DeletePayment({ payment }: { payment: IncomePayment }) {
  const remove = useDeleteRow("income_payments", "income_payments");

  return (
    <DeleteButton
      label="this payment"
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(payment.id, {
          onSuccess: () => toast.success("Payment removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function PaymentDialog({
  open,
  onOpenChange,
  streamOptions,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  streamOptions: { value: string; label: string }[];
  onSaved: () => void;
}) {
  const [form, setForm] = useState<PaymentForm>(EMPTY_FORM);
  const insert = useInsertRow("income_payments", "income_payments");

  useEffect(() => {
    if (open) setForm({ ...EMPTY_FORM, stream_id: streamOptions[0]?.value ?? "" });
  }, [open, streamOptions]);

  function set<K extends keyof PaymentForm>(key: K, value: PaymentForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (!form.stream_id) {
      toast.error("Choose the stream this payment belongs to.");
      return;
    }
    if (!Number(form.amount)) {
      toast.error("Enter the amount received.");
      return;
    }

    insert.mutate(
      {
        stream_id: form.stream_id,
        amount: Number(form.amount),
        received_on: form.received_on || todayISO(),
        payment_method: form.payment_method,
        note: form.note.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success("Payment recorded.");
          onSaved();
        },
        onError: (error) => toast.error(error.message),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record a payment</DialogTitle>
          <DialogDescription>
            Log money that has actually reached you, not what you expect to arrive.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Income stream"
            value={form.stream_id}
            onChange={(value) => set("stream_id", value)}
            options={streamOptions}
            className="sm:col-span-2"
          />
          <NumberField
            label="Amount received (UGX)"
            value={form.amount}
            onChange={(value) => set("amount", value)}
            placeholder="0"
          />
          <DateField
            label="Received on"
            value={form.received_on}
            onChange={(value) => set("received_on", value)}
          />
          <SelectField
            label="Method"
            value={form.payment_method}
            onChange={(value) => set("payment_method", value)}
            options={METHOD_OPTIONS}
          />
          <TextField
            label="Note"
            value={form.note}
            onChange={(value) => set("note", value)}
            placeholder="Invoice 12, client reference…"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={insert.isPending}>
            Record payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
