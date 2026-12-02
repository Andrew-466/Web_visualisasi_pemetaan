-- Jalankan di SQL Editor SETELAH supabase_setup.sql.
-- Admin = email berawalan "admin." atau "admin@" ; hanya admin yang boleh menghapus data dan mengubah pengaturan.
create or replace function is_admin() returns boolean language sql stable as $$
  select coalesce((auth.jwt() ->> 'email') ~* '^admin[.@]', false)
$$;

drop policy if exists "petugas hapus" on kasus;
create policy "admin hapus" on kasus for delete to authenticated using (is_admin());

create table if not exists pengaturan (
  key        text primary key,
  value      text not null,
  updated_at timestamptz default now()
);
alter table pengaturan enable row level security;
create policy "baca pengaturan"        on pengaturan for select to anon, authenticated using (true);
create policy "admin tulis pengaturan" on pengaturan for insert to authenticated with check (is_admin());
create policy "admin ubah pengaturan"  on pengaturan for update to authenticated using (is_admin()) with check (is_admin());
