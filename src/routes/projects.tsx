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
import { projectsOptions, type Project } from "@/lib/queries";
import { formatDate, formatUGX, todayISO } from "@/lib/format";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import { SCOPES, type Scope } from "@/lib/taxonomy";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects — Cash Flow Compass" },
      {
        name: "description",
        content:
          "Plan each project with a budget, track what you have spent, and the return you expect.",
      },
      { property: "og:title", content: "Projects — Cash Flow Compass" },
      {
        property: "og:description",
        content:
          "Plan each project with a budget, track what you have spent, and the return you expect.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

const STATUSES = [
  { value: "planning", label: "Planning" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const SCOPE_OPTIONS = SCOPES.map((s) => ({ value: s.value, label: s.label }));

type ProjectForm = {
  name: string;
  status: string;
  scope: string;
  budget: string;
  spent: string;
  expected_return: string;
  start_date: string;
  end_date: string;
  notes: string;
};

const EMPTY_FORM: ProjectForm = {
  name: "",
  status: "planning",
  scope: "business",
  budget: "",
  spent: "",
  expected_return: "",
  start_date: todayISO(),
  end_date: "",
  notes: "",
};

function toForm(project: Project): ProjectForm {
  return {
    name: project.name,
    status: project.status,
    scope: project.scope,
    budget: String(project.budget),
    spent: String(project.spent),
    expected_return: String(project.expected_return),
    start_date: project.start_date ?? "",
    end_date: project.end_date ?? "",
    notes: project.notes ?? "",
  };
}

function statusLabel(value: string): string {
  return STATUSES.find((status) => status.value === value)?.label ?? value;
}

function ProjectsPage() {
  const { scope } = useScopeFilter();
  const { data: projects = [], isPending } = useQuery(projectsOptions);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const visible = projects.filter((project) => matchesScope(scope, project.scope));

  const budget = visible.reduce((total, project) => total + Number(project.budget), 0);
  const spent = visible.reduce((total, project) => total + Number(project.spent), 0);
  const expected = visible.reduce((total, project) => total + Number(project.expected_return), 0);

  return (
    <>
      <PageHeader
        title="Projects"
        description="Budget, spend and expected return for everything you are working on."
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
              Add project
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Budgeted" value={formatUGX(budget)} />
        <SummaryCard label="Spent so far" value={formatUGX(spent)} tone="expense" />
        <SummaryCard label="Expected return" value={formatUGX(expected)} tone="income" />
      </div>

      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">Loading projects…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Add a project with its budget and the return you expect, then keep the spend up to date."
            action={
              <Button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setOpen(true);
                }}
              >
                <Plus className="size-4" />
                Add project
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Starts</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Spent</TableHead>
                  <TableHead className="text-right">Expected return</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell>{statusLabel(project.status)}</TableCell>
                    <TableCell className="capitalize">{project.scope}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(project.start_date)}
                    </TableCell>
                    <TableCell className="num text-right">{formatUGX(project.budget)}</TableCell>
                    <TableCell className="num text-right">{formatUGX(project.spent)}</TableCell>
                    <TableCell className="num text-right">
                      {formatUGX(project.expected_return)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${project.name}`}
                          onClick={() => {
                            setEditing(project);
                            setOpen(true);
                          }}
                        >
                          <Pencil className="size-4 text-muted-foreground" />
                        </Button>
                        <DeleteProject project={project} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ProjectDialog
        open={open}
        onOpenChange={setOpen}
        project={editing}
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

function DeleteProject({ project }: { project: Project }) {
  const remove = useDeleteRow("projects", "projects");

  return (
    <DeleteButton
      label={`the ${project.name} project`}
      disabled={remove.isPending}
      onDelete={() =>
        remove.mutate(project.id, {
          onSuccess: () => toast.success("Project removed."),
          onError: (error) => toast.error(error.message),
        })
      }
    />
  );
}

function ProjectDialog({
  open,
  onOpenChange,
  project,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  project: Project | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ProjectForm>(EMPTY_FORM);
  const insert = useInsertRow("projects", "projects");
  const update = useUpdateRow("projects", "projects");

  useEffect(() => {
    if (open) setForm(project ? toForm(project) : EMPTY_FORM);
  }, [open, project]);

  function set<K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const busy = insert.isPending || update.isPending;

  function submit() {
    if (!form.name.trim()) {
      toast.error("Give the project a name.");
      return;
    }

    const values = {
      name: form.name.trim(),
      status: form.status as Project["status"],
      scope: form.scope as Scope,
      budget: Number(form.budget) || 0,
      spent: Number(form.spent) || 0,
      expected_return: Number(form.expected_return) || 0,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      notes: form.notes.trim() || null,
    };

    if (project) {
      update.mutate(
        { id: project.id, values },
        {
          onSuccess: () => {
            toast.success("Project updated.");
            onSaved();
          },
          onError: (error) => toast.error(error.message),
        },
      );
      return;
    }

    insert.mutate(values, {
      onSuccess: () => {
        toast.success("Project added.");
        onSaved();
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            Set the budget, keep the spend current, and note what you expect back.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Project"
            value={form.name}
            onChange={(value) => set("name", value)}
            placeholder="Open a second branch"
            className="sm:col-span-2"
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
          <NumberField
            label="Budget (UGX)"
            value={form.budget}
            onChange={(value) => set("budget", value)}
            placeholder="0"
          />
          <NumberField
            label="Spent so far (UGX)"
            value={form.spent}
            onChange={(value) => set("spent", value)}
            placeholder="0"
          />
          <NumberField
            label="Expected return (UGX)"
            value={form.expected_return}
            onChange={(value) => set("expected_return", value)}
            placeholder="0"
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
            hint="Leave empty if it has no end date."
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
            {project ? "Save changes" : "Add project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
