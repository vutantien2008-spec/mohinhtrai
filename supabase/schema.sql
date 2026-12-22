-- =====================================================================
-- UET S-TECH STATION (5SS x RC x uetX)
-- Supabase Auth + Row-Level Security (RLS) Schema
-- Hướng dẫn: Copy toàn bộ file này dán vào Supabase -> SQL Editor -> Run
-- Nhớ thay 'admin-cua-ban@gmail.com' ở dòng cuối bằng email thật của bạn!
-- =====================================================================

-- 1. Bảng danh sách User được Admin cấp quyền chỉnh sửa & xem mã nguồn
create table if not exists public.authorized_users (
  email text primary key check (email = lower(trim(email))),
  full_name text not null default '',
  club text not null default '5SS' check (club in ('5SS', 'RC', 'uetX', 'Khác')),
  role text not null default 'editor' check (role in ('admin', 'editor')),
  added_by text,
  created_at timestamptz not null default now()
);

-- 2. Bảng lưu nội dung web (JSONB) — công khai cho mọi người đọc, chỉ user được cấp quyền mới sửa được
create table if not exists public.booth_content (
  id text primary key default 'main',
  data jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 3. Hàm kiểm tra quyền (SECURITY DEFINER để tránh lỗi đệ quy RLS)
create or replace function public.is_authorized_editor()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.authorized_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.is_admin_user()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.authorized_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role = 'admin'
  );
$$;

-- 4. Bật Row-Level Security (RLS)
alter table public.authorized_users enable row level security;
alter table public.booth_content enable row level security;

-- 5. Chính sách bảo mật cho bảng authorized_users
drop policy if exists "Users read own authorization or admin reads all" on public.authorized_users;
create policy "Users read own authorization or admin reads all"
  on public.authorized_users
  for select
  to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or public.is_admin_user()
  );

drop policy if exists "Only admins insert authorized users" on public.authorized_users;
create policy "Only admins insert authorized users"
  on public.authorized_users
  for insert
  to authenticated
  with check (public.is_admin_user());

drop policy if exists "Only admins update authorized users" on public.authorized_users;
create policy "Only admins update authorized users"
  on public.authorized_users
  for update
  to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

drop policy if exists "Only admins delete authorized users" on public.authorized_users;
create policy "Only admins delete authorized users"
  on public.authorized_users
  for delete
  to authenticated
  using (public.is_admin_user());

-- 6. Chính sách bảo mật cho bảng booth_content
drop policy if exists "Anyone can read booth content" on public.booth_content;
create policy "Anyone can read booth content"
  on public.booth_content
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authorized editors can insert booth content" on public.booth_content;
create policy "Authorized editors can insert booth content"
  on public.booth_content
  for insert
  to authenticated
  with check (public.is_authorized_editor());

drop policy if exists "Authorized editors can update booth content" on public.booth_content;
create policy "Authorized editors can update booth content"
  on public.booth_content
  for update
  to authenticated
  using (public.is_authorized_editor())
  with check (public.is_authorized_editor());

-- 7. THÊM EMAIL ADMIN ĐẦU TIÊN (ĐỔI THÀNH EMAIL CỦA BẠN TRƯỚC KHI BẤM RUN!)
insert into public.authorized_users (email, full_name, club, role, added_by)
values ('admin-cua-ban@gmail.com', 'Admin Trại Trưởng', '5SS', 'admin', 'system')
on conflict (email) do update set role = 'admin';
