-- ============================================================
-- Cash Flow Compass: core schema
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------
-- income_streams: how money comes in
-- ------------------------------------------------------------
create table public.income_streams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  source text not null default '',
  category text not null default 'other',
  scope text not null default 'personal' check (scope in ('personal', 'business')),
  expected_amount numeric(14,2) not null default 0 check (expected_amount >= 0),
  frequency text not null default 'monthly' check (frequency in ('one_off', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual')),
  currency text not null default 'UGX',
  start_date date,
  end_date date,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index income_streams_user_id_idx on public.income_streams (user_id, created_at desc);
create index income_streams_user_active_idx on public.income_streams (user_id, is_active);

grant select, insert, update, delete on public.income_streams to authenticated;
grant all on public.income_streams to service_role;

alter table public.income_streams enable row level security;

create policy "income_streams_select_own" on public.income_streams
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "income_streams_insert_own" on public.income_streams
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "income_streams_update_own" on public.income_streams
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "income_streams_delete_own" on public.income_streams
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger income_streams_set_updated_at before update on public.income_streams
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- income_payments: cash actually received against a stream
-- ------------------------------------------------------------
create table public.income_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  stream_id uuid not null references public.income_streams (id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  received_on date not null default current_date,
  payment_method text not null default '',
  note text,
  created_at timestamptz not null default now()
);

create index income_payments_user_id_idx on public.income_payments (user_id, received_on desc);
create index income_payments_stream_id_idx on public.income_payments (stream_id);

grant select, insert, update, delete on public.income_payments to authenticated;
grant all on public.income_payments to service_role;

alter table public.income_payments enable row level security;

create policy "income_payments_select_own" on public.income_payments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "income_payments_insert_own" on public.income_payments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "income_payments_update_own" on public.income_payments
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "income_payments_delete_own" on public.income_payments
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ------------------------------------------------------------
-- expense_entries: cash going out
-- ------------------------------------------------------------
create table public.expense_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  category text not null default 'other',
  scope text not null default 'personal' check (scope in ('personal', 'business')),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  spent_on date not null default current_date,
  payment_method text not null default '',
  is_recurring boolean not null default false,
  frequency text not null default 'monthly' check (frequency in ('one_off', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expense_entries_user_id_idx on public.expense_entries (user_id, spent_on desc);
create index expense_entries_user_scope_idx on public.expense_entries (user_id, scope);

grant select, insert, update, delete on public.expense_entries to authenticated;
grant all on public.expense_entries to service_role;

alter table public.expense_entries enable row level security;

create policy "expense_entries_select_own" on public.expense_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "expense_entries_insert_own" on public.expense_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "expense_entries_update_own" on public.expense_entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "expense_entries_delete_own" on public.expense_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger expense_entries_set_updated_at before update on public.expense_entries
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- investments
-- ------------------------------------------------------------
create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  type text not null default 'other',
  scope text not null default 'personal' check (scope in ('personal', 'business')),
  amount_invested numeric(14,2) not null default 0 check (amount_invested >= 0),
  current_value numeric(14,2) not null default 0 check (current_value >= 0),
  started_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index investments_user_id_idx on public.investments (user_id, created_at desc);

grant select, insert, update, delete on public.investments to authenticated;
grant all on public.investments to service_role;

alter table public.investments enable row level security;

create policy "investments_select_own" on public.investments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "investments_insert_own" on public.investments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "investments_update_own" on public.investments
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "investments_delete_own" on public.investments
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger investments_set_updated_at before update on public.investments
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- debts: money you owe and money owed to you
-- ------------------------------------------------------------
create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  direction text not null default 'i_owe' check (direction in ('i_owe', 'owed_to_me')),
  counterparty text not null default '',
  name text not null,
  principal numeric(14,2) not null default 0 check (principal >= 0),
  balance numeric(14,2) not null default 0 check (balance >= 0),
  interest_rate_percent numeric(6,2) not null default 0 check (interest_rate_percent >= 0),
  due_on date,
  status text not null default 'active' check (status in ('active', 'paid', 'restructured')),
  scope text not null default 'personal' check (scope in ('personal', 'business')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index debts_user_id_idx on public.debts (user_id, created_at desc);
create index debts_user_direction_idx on public.debts (user_id, direction);

grant select, insert, update, delete on public.debts to authenticated;
grant all on public.debts to service_role;

alter table public.debts enable row level security;

create policy "debts_select_own" on public.debts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "debts_insert_own" on public.debts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "debts_update_own" on public.debts
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "debts_delete_own" on public.debts
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger debts_set_updated_at before update on public.debts
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- debt_payments: repayments against a debt or credit
-- ------------------------------------------------------------
create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  debt_id uuid not null references public.debts (id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  paid_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index debt_payments_user_id_idx on public.debt_payments (user_id, paid_on desc);
create index debt_payments_debt_id_idx on public.debt_payments (debt_id);

grant select, insert, update, delete on public.debt_payments to authenticated;
grant all on public.debt_payments to service_role;

alter table public.debt_payments enable row level security;

create policy "debt_payments_select_own" on public.debt_payments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "debt_payments_insert_own" on public.debt_payments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "debt_payments_update_own" on public.debt_payments
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "debt_payments_delete_own" on public.debt_payments
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ------------------------------------------------------------
-- projects
-- ------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  status text not null default 'planning' check (status in ('planning', 'active', 'on_hold', 'completed', 'cancelled')),
  scope text not null default 'business' check (scope in ('personal', 'business')),
  budget numeric(14,2) not null default 0 check (budget >= 0),
  spent numeric(14,2) not null default 0 check (spent >= 0),
  expected_return numeric(14,2) not null default 0 check (expected_return >= 0),
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id, created_at desc);

grant select, insert, update, delete on public.projects to authenticated;
grant all on public.projects to service_role;

alter table public.projects enable row level security;

create policy "projects_select_own" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "projects_insert_own" on public.projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "projects_update_own" on public.projects
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "projects_delete_own" on public.projects
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- cash_plans: planned inflows and outflows
-- ------------------------------------------------------------
create table public.cash_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  direction text not null default 'in' check (direction in ('in', 'out')),
  category text not null default 'other',
  scope text not null default 'personal' check (scope in ('personal', 'business')),
  planned_amount numeric(14,2) not null default 0 check (planned_amount >= 0),
  actual_amount numeric(14,2) not null default 0 check (actual_amount >= 0),
  planned_on date,
  status text not null default 'planned' check (status in ('planned', 'on_track', 'done', 'missed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cash_plans_user_id_idx on public.cash_plans (user_id, planned_on desc);
create index cash_plans_user_direction_idx on public.cash_plans (user_id, direction);

grant select, insert, update, delete on public.cash_plans to authenticated;
grant all on public.cash_plans to service_role;

alter table public.cash_plans enable row level security;

create policy "cash_plans_select_own" on public.cash_plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "cash_plans_insert_own" on public.cash_plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cash_plans_update_own" on public.cash_plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "cash_plans_delete_own" on public.cash_plans
  for delete to authenticated using ((select auth.uid()) = user_id);

create trigger cash_plans_set_updated_at before update on public.cash_plans
  for each row execute function public.set_updated_at();
