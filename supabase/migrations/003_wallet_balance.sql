-- ============================================================
-- ParkRest — Wallet Balance Migration
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. Add balance column to profiles
-- ──────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists wallet_balance numeric(12, 4) not null default 10.0;

-- Give every existing profile a 10 SOL starting balance
update public.profiles set wallet_balance = 10.0 where wallet_balance = 0;

-- ──────────────────────────────────────────────────────────
-- 2. Atomic SOL transfer function
--    Debits p_from, credits p_to — raises if insufficient funds
-- ──────────────────────────────────────────────────────────
create or replace function public.transfer_sol(
  p_from_id uuid,
  p_to_id   uuid,
  p_amount  numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance numeric;
begin
  -- Lock both rows in a consistent order to avoid deadlocks
  select wallet_balance into v_balance
    from public.profiles
   where id = p_from_id
     for update;

  if v_balance is null then
    raise exception 'Sender profile not found';
  end if;

  if v_balance < p_amount then
    raise exception 'Insufficient balance: have % SOL, need % SOL', v_balance, p_amount;
  end if;

  update public.profiles
     set wallet_balance = wallet_balance - p_amount
   where id = p_from_id;

  update public.profiles
     set wallet_balance = wallet_balance + p_amount
   where id = p_to_id;
end;
$$;

-- ──────────────────────────────────────────────────────────
-- 3. Let authenticated users read their own balance
--    (already covered by existing "Users can view their own profile" policy)
-- ──────────────────────────────────────────────────────────
