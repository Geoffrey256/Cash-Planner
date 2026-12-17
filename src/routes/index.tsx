import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EmptyState, PageHeader, ScopeSwitch } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { matchesScope, useScopeFilter } from "@/components/scope-context";
import {
  cashPlansOptions,
  debtsOptions,
  expenseEntriesOptions,
  incomePaymentsOptions,
  incomeStreamsOptions,
  investmentsOptions,
  projectsOptions,
} from "@/lib/queries";
import { formatCompactUGX, formatUGX, lastMonthKeys, monthKey, monthLabel } from "@/lib/format";
import { categoryLabel, monthlyEquivalent } from "@/lib/taxonomy";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cash Flow Compass — your money, all in one view" },
      {
        name: "description",
        content:
          "See expected income against what actually arrived, what left your accounts, what you have invested, and what you owe or are owed.",
      },
      { property: "og:title", content: "Cash Flow Compass — your money, all in one view" },
      {
        property: "og:description",
        content:
          "See expected income against what actually arrived, what left your accounts, what you have invested, and what you owe or are owed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { scope } = useScopeFilter();

  const { data: streams = [] } = useQuery(incomeStreamsOptions);
  const { data: payments = [] } = useQuery(incomePaymentsOptions);
  const { data: expenses = [] } = useQuery(expenseEntriesOptions);
  const { data: investments = [] } = useQuery(investmentsOptions);
  const { data: debts = [] } = useQuery(debtsOptions);
  const { data: projects = [] } = useQuery(projectsOptions);
  const { data: plans = [] } = useQuery(cashPlansOptions);

  const visibleStreams = streams.filter(
    (stream) => stream.is_active && (!stream.start_date || stream.start_date <= new Date().toISOString().slice(0, 10)) && (!stream.end_date || stream.end_date >= new Date().toISOString().slice(0, 10)) && matchesScope(scope, stream.scope),
  );
  const streamById = new Map(streams.map((stream) => [stream.id, stream]));

  const visiblePayments = payments.filter((payment) => {
    const stream = streamById.get(payment.stream_id);
    return stream ? matchesScope(scope, stream.scope) : scope === "all";
  });
  const visibleExpenses = expenses.filter((expense) => matchesScope(scope, expense.scope));
  const visibleInvestments = investments.filter((investment) =>
    matchesScope(scope, investment.scope),
  );
  const visibleDebts = debts.filter((debt) => matchesScope(scope, debt.scope));
  const visibleProjects = projects.filter((project) => matchesScope(scope, project.scope));
  const visiblePlans = plans.filter((plan) => matchesScope(scope, plan.scope));

  const thisMonth = monthKey(new Date());

  const expectedMonthly = visibleStreams.reduce(
    (total, stream) => total + monthlyEquivalent(Number(stream.expected_amount), stream.frequency),
    0,
  );

  const receivedThisMonth = visiblePayments
    .filter((payment) => monthKey(payment.received_on) === thisMonth)
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const spentThisMonth = visibleExpenses
    .filter((expense) => monthKey(expense.spent_on) === thisMonth)
    .reduce((total, expense) => total + Number(expense.amount), 0);

  const netThisMonth = receivedThisMonth - spentThisMonth;

  const invested = visibleInvestments.reduce(
    (total, item) => total + Number(item.amount_invested),
    0,
  );
  const worthNow = visibleInvestments.reduce(
    (total, item) => total + Number(item.current_value),
    0,
  );

  const owed = visibleDebts
    .filter((debt) => debt.direction === "i_owe")
    .reduce((total, debt) => total + Number(debt.balance), 0);
  const receivable = visibleDebts
    .filter((debt) => debt.direction === "owed_to_me")
    .reduce((total, debt) => total + Number(debt.balance), 0);

  const projectBudget = visibleProjects.reduce((total, project) => total + Number(project.budget), 0);
  const projectSpent = visibleProjects.reduce((total, project) => total + Number(project.spent), 0);

  const monthKeys = lastMonthKeys(6);
  const chartData = monthKeys.map((key) => ({
    month: monthLabel(key),
    in: visiblePayments
      .filter((payment) => monthKey(payment.received_on) === key)
      .reduce((total, payment) => total + Number(payment.amount), 0),
    out: visibleExpenses
      .filter((expense) => monthKey(expense.spent_on) === key)
      .reduce((total, expense) => total + Number(expense.amount), 0),
  }));

  const byCategory = new Map<string, number>();
  for (const stream of visibleStreams) {
    const current = byCategory.get(stream.category) ?? 0;
    byCategory.set(
      stream.category,
      current + monthlyEquivalent(Number(stream.expected_amount), stream.frequency),
    );
  }
  const categoryData = [...byCategory.entries()]
    .map(([category, value]) => ({ category: categoryLabel(category), value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const topCategoryValue = categoryData[0]?.value ?? 0;

  const hasAnything =
    streams.length + payments.length + expenses.length + investments.length + debts.length > 0;

  const plannedThisMonth = visiblePlans
    .filter((plan) => plan.planned_on && monthKey(plan.planned_on) === thisMonth)
    .reduce((total, plan) => total + Number(plan.planned_amount), 0);

  return (
    <>
      <PageHeader
        title="Overview"
        description="Expected income, money that actually arrived, and what left — personal and business together."
        action={<ScopeSwitch />}
      />

      {!hasAnything ? (
        <div className="mt-6">
          <EmptyState
            title="Your ledger is empty"
            description="Start by defining the streams your money comes from. Everything else builds on those."
            action={
              <Button type="button" asChild>
                <Link to="/income">Add your first income stream</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Recurring income / month" value={formatUGX(expectedMonthly)} tone="income" />
            <StatCard label="Received this month" value={formatUGX(receivedThisMonth)} tone="income" />
            <StatCard label="Cash out this month" value={formatUGX(spentThisMonth)} tone="expense" />
            <StatCard
              label="Net cash flow"
              value={`${netThisMonth >= 0 ? "+" : "−"}${formatUGX(Math.abs(netThisMonth))}`}
              tone={netThisMonth >= 0 ? "income" : "expense"}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="rounded-lg border border-border bg-card p-5 lg:col-span-2">
              <h2 className="display text-lg">Cash in against cash out</h2>
              <p className="mt-1 text-xs text-muted-foreground">The last six months.</p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={72}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      tickFormatter={(value: number) => formatCompactUGX(value)}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--color-muted)", opacity: 0.4 }}
                      formatter={(value: number, name: string) => [
                        formatUGX(value),
                        name === "in" ? "Cash in" : "Cash out",
                      ]}
                      contentStyle={{
                        backgroundColor: "var(--color-popover)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "var(--radius-md)",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      formatter={(value: string) => (value === "in" ? "Cash in" : "Cash out")}
                      wrapperStyle={{ fontSize: "12px" }}
                    />
                    <Bar dataKey="in" fill="var(--color-income)" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="out" fill="var(--color-expense)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="display text-lg">Where income is expected</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Per month, from the streams you marked active.
              </p>
              {categoryData.length === 0 ? (
                <p className="mt-6 text-sm text-muted-foreground">
                  No active streams yet. Add one to see the split.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {categoryData.map((item, index) => (
                    <li key={item.category} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate">{item.category}</span>
                        <span className="num shrink-0">{formatUGX(item.value)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${topCategoryValue ? (item.value / topCategoryValue) * 100 : 0}%`,
                            backgroundColor: `var(--color-chart-${(index % 5) + 1})`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <PositionCard
              title="Investments"
              to="/investments"
              rows={[
                { label: "Put in", value: formatUGX(invested) },
                { label: "Worth now", value: formatUGX(worthNow) },
                {
                  label: "Gain / loss",
                  value: `${worthNow - invested >= 0 ? "+" : "−"}${formatUGX(Math.abs(worthNow - invested))}`,
                  tone: worthNow - invested >= 0 ? "income" : "expense",
                },
              ]}
            />
            <PositionCard
              title="Debts & credits"
              to="/debts"
              rows={[
                { label: "You owe", value: formatUGX(owed), tone: "expense" },
                { label: "Owed to you", value: formatUGX(receivable), tone: "income" },
                {
                  label: "Net position",
                  value: `${receivable - owed >= 0 ? "+" : "−"}${formatUGX(Math.abs(receivable - owed))}`,
                  tone: receivable - owed >= 0 ? "income" : "expense",
                },
              ]}
            />
            <PositionCard
              title="Projects & plans"
              to="/projects"
              rows={[
                { label: "Project budget", value: formatUGX(projectBudget) },
                { label: "Spent on projects", value: formatUGX(projectSpent), tone: "expense" },
                { label: "Planned this month", value: formatUGX(plannedThisMonth) },
              ]}
            />
          </div>
        </>
      )}
    </>
  );
}

function StatCard({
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
        className={`num mt-2 text-2xl ${
          tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function PositionCard({
  title,
  to,
  rows,
}: {
  title: string;
  to: "/investments" | "/debts" | "/projects";
  rows: { label: string; value: string; tone?: "income" | "expense" }[];
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="display text-lg">{title}</h2>
        <Link to={to} className="text-xs text-primary underline-offset-4 hover:underline">
          Open
        </Link>
      </div>
      <dl className="mt-4 space-y-2.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd
              className={`num ${
                row.tone === "income" ? "text-income" : row.tone === "expense" ? "text-expense" : ""
              }`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
