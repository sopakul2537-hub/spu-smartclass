-- SPU SmartClass: ตั้งค่าฐานข้อมูลบน Supabase (รันครั้งเดียวใน SQL Editor)
-- ข้อมูลของอาจารย์แต่ละคนเก็บเป็นพื้นที่งาน (workspace) ที่เจ้าของเท่านั้นอ่าน/แก้ได้
-- นักศึกษาเห็นเฉพาะข้อมูลสาธารณะที่ตัดข้อมูลส่วนตัวแล้ว (pub) และส่งข้อมูลเข้า "กล่องรับ" (inbox) ผ่านฟังก์ชันเท่านั้น

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  pub jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists workspaces_owner_idx on public.workspaces (owner);
alter table public.workspaces enable row level security;
drop policy if exists "owner manages own workspace" on public.workspaces;
create policy "owner manages own workspace" on public.workspaces
  for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));
grant select, insert, update, delete on public.workspaces to authenticated;

create table if not exists public.inbox (
  id bigint generated always as identity primary key,
  ws uuid not null references public.workspaces (id) on delete cascade,
  ops jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists inbox_ws_idx on public.inbox (ws, id);
alter table public.inbox enable row level security;
drop policy if exists "owner reads inbox" on public.inbox;
create policy "owner reads inbox" on public.inbox
  for select to authenticated
  using (exists (select 1 from public.workspaces w where w.id = ws and w.owner = (select auth.uid())));
drop policy if exists "owner clears inbox" on public.inbox;
create policy "owner clears inbox" on public.inbox
  for delete to authenticated
  using (exists (select 1 from public.workspaces w where w.id = ws and w.owner = (select auth.uid())));
grant select, delete on public.inbox to authenticated;

-- นักศึกษาอ่านข้อมูลสาธารณะของพื้นที่งาน (ไม่มีคะแนน อีเมล เบอร์โทร PIN หรือเฉลย)
create or replace function public.get_pub(p_ws uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$ select w.pub from public.workspaces w where w.id = p_ws $$;

-- นักศึกษาอ่านสถานะเกม SPU SANOOK เฉพาะเกมเดียว (เบากว่า get_pub ตอนเล่นสด)
create or replace function public.get_game(p_ws uuid, p_id text)
returns jsonb language sql stable security definer set search_path = ''
as $$ select g from public.workspaces w, jsonb_array_elements(coalesce(w.pub->'games','[]'::jsonb)) g
  where w.id = p_ws and g->>'id' = p_id limit 1 $$;

-- นักศึกษาส่งการเช็กชื่อ งาน การลงทะเบียน แบบฟอร์ม และคำตอบสอบ เข้ากล่องรับ
create or replace function public.send_ops(p_ws uuid, p_ops jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if jsonb_typeof(p_ops) is distinct from 'array' or jsonb_array_length(p_ops) = 0
     or jsonb_array_length(p_ops) > 50 or length(p_ops::text) > 50000 then
    raise exception 'invalid payload';
  end if;
  if not exists (select 1 from public.workspaces w where w.id = p_ws) then
    raise exception 'workspace not found';
  end if;
  if (select count(*) from public.inbox i where i.ws = p_ws and i.created_at > now() - interval '1 minute') >= 600 then
    raise exception 'too many requests';
  end if;
  insert into public.inbox (ws, ops) values (p_ws, p_ops);
end $$;

revoke all on function public.get_pub(uuid) from public;
revoke all on function public.send_ops(uuid, jsonb) from public;
revoke all on function public.get_game(uuid, text) from public;
grant execute on function public.get_pub(uuid) to anon, authenticated;
grant execute on function public.send_ops(uuid, jsonb) to anon, authenticated;
grant execute on function public.get_game(uuid, text) to anon, authenticated;
