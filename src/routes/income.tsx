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
import { incomeStreamsOptions, type IncomeStream } from "@/lib/queries";
import { formatUGX, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import {
  FREQUENCIES,
  INCOME_CATEGORIES,
  SCOPES,
  categoryLabel,
  frequencyLabel,
  monthlyEquivalent,
  type Frequency,
  type Scope,
} from "@/lib/taxonomy";

export const Route = createFileRoute("/income")({
  head: () => ({
    meta: [
      { title: "Income streams — Cash Flow Compass" },
      {
        name: "description",
        content:
          "Define every cash inflow by stream, source, category, expected amount and how often it arrives.",
      },
      { property: "og:title", content: "Income streams — Cash Flow Compass" },
      {
        property: "og:description",
        content:
          "Define every cash inflow by stream, source, category, expected amount and how often it arrives.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IncomeStreamsPage,
});

type StreamForm = {
  name: string;
  source: string;
  category: string;
  scope: string;
  expected_amount: string;
  frequency: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  notes: string;
};

const EMPTY_FORM: StreamForm = {
  name: "",
  source: "",
  category: "salary",
  scope: "personal",
  expected_amount: "",
  frequency: "monthly",
  start_date: todayISO(),
  end_date: "",
  is_active: true,
  notes: "",
};

function toForm(stream: IncomeStream): StreamForm {
  return {
    name: stream.name,
    source: stream.source,
    category: stream.category,
    scope: stream.scope,
    expected_amount: String(stream.expected_amount),
    frequency: stream.frequency,
    start_date: stream.start_date ?? "",
    end_date: stream.end_date ?? "",
    is_active: stream.is_active,
    notes: stream.notes ?? "",
  };
}

const CATEGORY_OPTIONS = INCOME_CATEGORIES.map((value) => ({
  value,
  label: categoryLabel(value),
}));

const FREQUENCY_OPTIONS = FREQUENCIES.map((f) => ({ value: f.value, label: f.label }));

const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));

function IncomeStreamsPage() {
  const { scope } = useScopeFilter();
  const { data: streams = [], isPending } = useQuery(incomeStreamsOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<IncomeStream | null>(null);

  const visible = streams.filter((stream) => matchesScope(scope, stream.scope));

  function openNew() {
    setEditing(null);
    setOpen(true);
  }

  function openEdit(stream: IncomeStream) {
    setEditing(stream);
    setOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Income streams"
        description="Every way money comes in, defined by source, category, amount and frequency."
        action={
          <div className="flex items-center gap-3">
            <ScopeSwitch />
            <Button type="button" onClick={openNew}>
              <Plus className="size-4" />
              Add stream
            </Button>
          </div>
        }
      />

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading streams…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No income streams yet"
            description="Add the first way money comes in — a salary, a business line, rent from a property — and set how often it arrives."
            action={
              <Button type="button" onClick={openNew}>
                <Plus className="size-4" />
                Add stream
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stream</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead className="text-right">Per month</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((stream) => (
                  <TableRow key={stream.id}>
                    <TableCell className="font-medium">{stream.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {stream.source || "—"}
                    </TableCell>
                    <TableCell>{categoryLabel(stream.category)}</TableCell>
                    <TableCell className="capitalize">{stream.scope}</TableCell>
                    <TableCell className="num text-right">
                      {formatUGX(stream.expected_amount)}
                    </TableCell>
                    <TableCell>{frequencyLabel(stream.frequency)}</TableCell>
                    <TableCell className="num text-right">
                      {formatUGX(monthlyEquivalent(Number(stream.expected_amount), stream.frequency))}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          stream.is_active
                            ? "rounded-full bg-income/15 px-2 py-0.5 text-xs font-medium text-income"
                            : "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                        }
                      >
                        {stream.is_active ? "Active" : "Stopped"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${stream.name}`}
                          onClick={() => openEdit(stream)}
                        >
                          <Pencil className="size-4 text-muted-foreground" />
                        </Button>
                        <DeleteRow stream={stream} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <StreamDialog
        open={open}
        onOpenChange={setOpen}
        stream={editing}
        onSaved={() => {
          setOpen(false);
          setEditing(null);
        }}
      />
    </>
  );
}

function DeleteRow({ stream }: { stream: IncomeStream }) {
  const remove = useDeleteRow("income_streams", "income_streams");

  return (
    <DeleteButton
      label={`the ${stream.name} stream`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(stream.id, {
          onSuccess: () => toast.success(`${stream.name} removed.`),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function StreamDialog({
  open,
  onOpenChange,
  stream,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  stream: IncomeStream | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<StreamForm>(EMPTY_FORM);
  const insert = useInsertRow("income_streams", "income_streams");
  const update = useUpdateRow("income_streams", "income_streams");

  useEffect(() => {
    if (open) setForm(stream ? toForm(stream) : EMPTY_FORM);
  }, [open, stream]);

  function set<K extends keyof StreamForm>(key: K, value: StreamForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the stream a name.");
      return;
    }

    const values = {
      name: form.name.trim(),
      source: form.source.trim(),
      category: form.category,
      scope: form.scope as Scope,
      expected_amount: Number(form.expected_amount) || 0,
      frequency: form.frequency as Frequency,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      is_active: form.is_active,
      notes: form.notes.trim() || null,
    };

    if (stream) {
      update.mutate(
        { id: stream.id, values },
        {
          onSuccess: () => {
            toast.success("Stream updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Stream added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{stream ? "Edit income stream" : "New income stream"}</DialogTitle>
          <DialogDescription>
            Describe where the money comes from and how often it is expected.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Stream name"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Sales at the shop"
            className="sm:col-span-2"
          />
          <TextField
            label="Source"
            value={form.source}
            onChange={(value) => set("source", value)}
            placeholder="Who or what pays it"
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
            label="Expected amount (UGX)"
            value={form.expected_amount}
            onChange={(value) => set("expected_amount", value)}
            placeholder="0"
          />
          <SelectField
            label="Frequency"
            value={form.frequency}
            onChange={(value) => set("frequency", value)}
            options={FREQUENCY_OPTIONS}
          />
          <DateField
            label="Starts on"
            value={form.start_date}
            onChange={(value) => set("start_date", value)}
          />
          <DateField
            label="Ends on"
            value={form.end_date}
            onChange={(value) => set("end_date", value)}
            hint="Leave empty if it keeps going."
          />
          <TextareaField
            label="Notes"
            value={form.notes}
            onChange={(value) => set("notes", value)}
            placeholder="Anything worth remembering about this stream"
            className="sm:col-span-2"
          />
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5 sm:col-span-2">
            <span className="text-sm">Still receiving this</span>
            <Switch
              checked={form.is_active}
              onCheckedChange={(checked) => set("is_active", checked)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={busy}>
            {stream ? "Save changes" : "Add stream"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
