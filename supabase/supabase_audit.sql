-- Jalankan di SQL Editor SETELAH supabase_setup.sql (dan supabase_admin.sql). Aman dijalankan berulang.
-- Mencatat otomatis siapa yang menginput & terakhir mengubah sebuah kasus. Tidak membuat tabel log baru,
-- jadi penyimpanan praktis tidak bertambah. Diisi oleh database dari akun yang login (tidak bisa dipalsukan aplikasi).
alter table kasus
  add column if not exists dibuat_oleh text,
  add column if not exists diubah_oleh text,
  add column if not exists diubah_pada timestamptz;

create or replace function catat_pengubah() returns trigger language plpgsql as $$
declare em text := coalesce(auth.jwt() ->> 'email', current_user);
begin
  if tg_op = 'INSERT' then
    new.dibuat_oleh := em;
  else
    new.dibuat_oleh := old.dibuat_oleh;   -- penginput asli tidak berubah
  end if;
  new.diubah_oleh := em;
  new.diubah_pada := now();
  return new;
end $$;

drop trigger if exists trg_catat_pengubah on kasus;
create trigger trg_catat_pengubah before insert or update on kasus
  for each row execute function catat_pengubah();
