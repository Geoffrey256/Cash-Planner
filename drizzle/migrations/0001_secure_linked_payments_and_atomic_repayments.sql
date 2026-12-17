alter table public.income_streams add constraint income_streams_owner_id_unique unique(user_id,id);
alter table public.debts add constraint debts_owner_id_unique unique(user_id,id);
alter table public.income_payments add constraint income_payment_owner_stream foreign key(user_id,stream_id) references public.income_streams(user_id,id) on delete cascade;
alter table public.debt_payments add constraint debt_payment_owner_debt foreign key(user_id,debt_id) references public.debts(user_id,id) on delete cascade;
create or replace function public.apply_debt_payment() returns trigger language plpgsql security invoker set search_path=public as $$
declare target_id uuid; owner_id uuid; delta numeric; remaining numeric;
begin
 if TG_OP='UPDATE' and (NEW.debt_id<>OLD.debt_id or NEW.user_id<>OLD.user_id) then raise exception 'A repayment cannot be moved to another debt.'; end if;
 if TG_OP='DELETE' then target_id:=OLD.debt_id; owner_id:=OLD.user_id; delta:=-OLD.amount;
 else target_id:=NEW.debt_id; owner_id:=NEW.user_id; delta:=NEW.amount; if NEW.amount<=0 then raise exception 'Enter a positive repayment amount.'; end if; if TG_OP='UPDATE' then delta:=NEW.amount-OLD.amount; end if; end if;
 select balance into remaining from public.debts where id=target_id and user_id=owner_id for update;
 if not found then if TG_OP='DELETE' then return OLD; end if; raise exception 'Debt not found.'; end if;
 if delta>remaining then raise exception 'The repayment exceeds the remaining balance.'; end if;
 update public.debts set balance=remaining-delta,status=case when remaining-delta=0 then 'paid' when status='paid' then 'active' else status end where id=target_id and user_id=owner_id;
 if TG_OP='DELETE' then return OLD; end if; return NEW;
end; $$;
create trigger apply_debt_payment before insert or update or delete on public.debt_payments for each row execute function public.apply_debt_payment();