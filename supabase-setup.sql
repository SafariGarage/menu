-- ==========================================================
-- SAFARI GARAGE - SQL Supabase (login staf username+OTP & menu cloud)
-- Supabase -> SQL Editor -> New query -> paste semua -> Run
-- Aman dijalankan ulang.
-- ==========================================================

-- 1. DAFTAR STAF  (username -> email tujuan OTP)
create table if not exists public.staff_access (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null check (role in ('cashier', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.staff_access add column if not exists username text;
create unique index if not exists staff_access_username_key on public.staff_access (lower(username));

-- >>> EDIT di sini: tambah / ubah staf <<<
-- admin  : bisa masuk Admin DAN Kasir
-- cashier: hanya Kasir
insert into public.staff_access (username, email, role, is_active) values
  ('rido',  'retrogarage717@gmail.com',  'admin',   true),
  ('sekai', 'GANTI_EMAIL_SEKAI@gmail.com', 'cashier', true)
on conflict (email) do update
  set username = excluded.username, role = excluded.role, is_active = true;
-- Untuk menonaktifkan staf:  update public.staff_access set is_active=false where username='sekai';

-- 2. FUNGSI AKSES
create or replace function public.is_authorized_staff(required_role text default null)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.staff_access s
    where lower(s.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and s.is_active = true
      and (required_role is null or s.role = required_role or s.role = 'admin')
  );
$$;

-- Cek username untuk layar login (return email jika username terdaftar utk mode itu)
create or replace function public.staff_lookup(p_username text, p_mode text)
returns text language sql security definer set search_path = public as $$
  select s.email from public.staff_access s
  where lower(s.username) = lower(trim(p_username)) and s.is_active = true
    and (case when p_mode = 'admin' then s.role = 'admin' else s.role in ('cashier','admin') end)
  limit 1;
$$;
grant execute on function public.staff_lookup(text, text) to anon, authenticated;
grant execute on function public.is_authorized_staff(text) to anon, authenticated;

alter table public.staff_access enable row level security;
drop policy if exists "Staff can read own access" on public.staff_access;
create policy "Staff can read own access" on public.staff_access for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email') and is_active = true);

-- 3. MENU (dibaca semua orang, hanya ADMIN yang boleh ubah)
create table if not exists public.menu_items (
  id text primary key,
  category text not null check (category in ('Coffee','Bakery')),
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.menu_items enable row level security;

drop policy if exists "Public read menu" on public.menu_items;
create policy "Public read menu" on public.menu_items for select to anon, authenticated using (true);

drop policy if exists "Admin manage menu" on public.menu_items;
create policy "Admin manage menu" on public.menu_items for all to authenticated
  using (public.is_authorized_staff('admin')) with check (public.is_authorized_staff('admin'));

-- 4. FOTO MENU (Storage)
insert into storage.buckets (id, name, public) values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read menu images" on storage.objects;
create policy "Public read menu images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'menu-images');
drop policy if exists "Admin write menu images" on storage.objects;
create policy "Admin write menu images" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and public.is_authorized_staff('admin'));
drop policy if exists "Admin update menu images" on storage.objects;
create policy "Admin update menu images" on storage.objects for update to authenticated
  using (bucket_id = 'menu-images' and public.is_authorized_staff('admin'));
drop policy if exists "Admin delete menu images" on storage.objects;
create policy "Admin delete menu images" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and public.is_authorized_staff('admin'));

-- 5. REALTIME (menu berubah -> semua layar update sendiri)
do $$ begin
  alter publication supabase_realtime add table public.menu_items;
exception when duplicate_object then null; end $$;

-- ==========================================================
-- 6. PESANAN (orders) + STATUS HABIS (app_state)
-- ==========================================================
create table if not exists public.orders (
  id text primary key,
  status text not null default 'new',
  paid boolean not null default false,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;

-- pelanggan (anon) hanya boleh MEMBUAT pesanan baru, tidak bisa baca/ubah
drop policy if exists "Customers create orders" on public.orders;
create policy "Customers create orders" on public.orders for insert to anon, authenticated
  with check (status = 'new');
-- kasir & admin: baca, ubah, hapus semua pesanan
drop policy if exists "Staff manage orders" on public.orders;
create policy "Staff manage orders" on public.orders for all to authenticated
  using (public.is_authorized_staff('cashier')) with check (public.is_authorized_staff('cashier'));

-- pelanggan cek status pesanannya sendiri (hanya status & lunas, via ID pesanan)
create or replace function public.order_status(p_ids text[])
returns table (id text, status text, paid boolean)
language sql security definer set search_path = public as $$
  select o.id, o.status, o.paid from public.orders o where o.id = any(p_ids);
$$;

create table if not exists public.app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_state enable row level security;
drop policy if exists "Public read app_state" on public.app_state;
create policy "Public read app_state" on public.app_state for select to anon, authenticated using (true);
drop policy if exists "Staff write app_state" on public.app_state;
create policy "Staff write app_state" on public.app_state for all to authenticated
  using (public.is_authorized_staff('cashier')) with check (public.is_authorized_staff('cashier'));

-- ==========================================================
-- 7. IZIN AKSES (GRANT) - wajib supaya tidak "permission denied"
-- ==========================================================
grant usage on schema public to anon, authenticated;
grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;
grant select on public.staff_access to authenticated;
grant insert on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;
grant select on public.app_state to anon, authenticated;
grant insert, update, delete on public.app_state to authenticated;
grant execute on function public.staff_lookup(text, text) to anon, authenticated;
grant execute on function public.is_authorized_staff(text) to anon, authenticated;
grant execute on function public.order_status(text[]) to anon, authenticated;
