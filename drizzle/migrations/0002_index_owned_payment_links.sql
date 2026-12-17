create index income_payments_owner_stream_idx on public.income_payments(user_id,stream_id);
create index debt_payments_owner_debt_idx on public.debt_payments(user_id,debt_id);