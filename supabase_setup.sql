-- Jalankan sekali di Supabase: menu "SQL Editor" > New query > tempel > Run.
create table if not exists kasus (
  id         bigint primary key,
  usia       int  not null,
  rt         text not null,          -- contoh: 24
  kel        text not null,          -- Harapan Baru / Rapak Dalam
  penyakit   text not null,          -- dbd, diarep, tbc, ispa, hipertensi
  status     text not null,          -- aktif, sembuh, pantau
  tanggal    date not null,
  lat        double precision,
  lng        double precision,
  created_at timestamptz default now()
);

alter table kasus enable row level security;

-- Siapa pun boleh MELIHAT (peta publik & videotron). Data tidak memuat nama pasien.
create policy "baca publik"   on kasus for select to anon, authenticated using (true);
-- Hanya petugas yang sudah login boleh menambah / mengubah / menghapus.
create policy "petugas tambah" on kasus for insert to authenticated with check (true);
create policy "petugas ubah"   on kasus for update to authenticated using (true) with check (true);
create policy "petugas hapus"  on kasus for delete to authenticated using (true);
