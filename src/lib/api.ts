import type { Case } from "../types";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** true bila Supabase sudah dikonfigurasi di file .env; kalau false, aplikasi memakai mode demo lokal. */
export const BACKEND_ON = !!(URL_ && KEY);

const TOKEN_KEY = "puskesmas_sb_token_v1";
interface Tok { access: string; refresh: string; exp: number }
const getTok = (): Tok | null => { try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null"); } catch { return null; } };
const setTok = (t: Tok | null) => (t ? localStorage.setItem(TOKEN_KEY, JSON.stringify(t)) : localStorage.removeItem(TOKEN_KEY));

interface Row { id: number; usia: number; rt: string; kel: string; penyakit: string; status: string; tanggal: string; lat: number; lng: number; dibuat_oleh?: string | null; diubah_oleh?: string | null; diubah_pada?: string | null }
const toCase = (r: Row): Case => ({ ...r, nama: `Kasus #${r.id}`, rw: "-" }) as Case;
// Kolom pencatat (dibuat_oleh, dst.) sengaja tidak dikirim: diisi trigger database dari akun yang login.
const toRow = (c: Case) => ({ id: c.id, usia: c.usia, rt: c.rt, kel: c.kel ?? "", penyakit: c.penyakit, status: c.status, tanggal: c.tanggal, lat: c.lat, lng: c.lng });

function saveAuth(j: { access_token: string; refresh_token: string; expires_in: number }) {
  setTok({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000 });
}

export async function signIn(email: string, password: string): Promise<boolean> {
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
  });
  if (!r.ok) return false;
  saveAuth(await r.json());
  return true;
}
export const signOut = () => setTok(null);
/** true bila token login Supabase masih tersimpan (dipakai untuk memulihkan sesi setelah refresh). */
export const hasToken = () => !!getTok();

async function accessToken(): Promise<string> {
  let t = getTok();
  if (!t) throw new Error("Belum login");
  if (t.exp - Date.now() < 60_000) {
    const r = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST", headers: { apikey: KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: t.refresh }),
    });
    if (!r.ok) { setTok(null); throw new Error("Sesi berakhir, silakan masuk lagi"); }
    saveAuth(await r.json()); t = getTok()!;
  }
  return t.access;
}

// Kunci lama (anon, berawalan "eyJ") boleh dikirim sebagai Bearer; kunci baru (sb_publishable_...) hanya lewat header apikey.
const anonHeaders = (): Record<string, string> => (KEY!.startsWith("eyJ") ? { apikey: KEY!, Authorization: `Bearer ${KEY}` } : { apikey: KEY! });

export async function fetchCases(): Promise<Case[]> {
  const r = await fetch(`${URL_}/rest/v1/kasus?select=*&order=tanggal.desc&limit=5000`, { headers: anonHeaders() });
  if (!r.ok) throw new Error("Gagal memuat data");
  return ((await r.json()) as Row[]).map(toCase);
}

async function write(method: "POST" | "PATCH" | "DELETE", query: string, body?: object) {
  const r = await fetch(`${URL_}/rest/v1/kasus${query}`, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { apikey: KEY!, Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", Prefer: "return=minimal" },
  });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "Tidak punya izin menyimpan data" : "Gagal menyimpan data");
}
export const insertCase = (c: Case) => write("POST", "", toRow(c));
export const updateCase = (c: Case) => write("PATCH", `?id=eq.${c.id}`, toRow(c));
export const deleteCaseApi = (id: number) => write("DELETE", `?id=eq.${id}`);

// ---- Pengaturan bersama (teks berjalan videotron) ----
export async function fetchSetting(key: string): Promise<string | null> {
  const r = await fetch(`${URL_}/rest/v1/pengaturan?key=eq.${encodeURIComponent(key)}&select=value`, { headers: anonHeaders() });
  if (!r.ok) return null;
  const j = (await r.json()) as { value: string }[];
  return j[0]?.value ?? null;
}
export async function saveSetting(key: string, value: string): Promise<void> {
  const r = await fetch(`${URL_}/rest/v1/pengaturan?on_conflict=key`, {
    method: "POST", body: JSON.stringify({ key, value }),
    headers: { apikey: KEY!, Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
  });
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { message?: string };
    const m = j.message || "";
    if (r.status === 404 || /does not exist|schema cache/i.test(m))
      throw new Error("Tabel 'pengaturan' belum ada di Supabase. Jalankan file supabase/supabase_admin.sql di SQL Editor.");
    if (r.status === 401 || r.status === 403 || /row-level security/i.test(m))
      throw new Error("Ditolak database (RLS). Pastikan akun berawalan 'admin.' dan supabase_admin.sql sudah dijalankan.");
    throw new Error(`Gagal menyimpan pengaturan (${r.status})${m ? ": " + m : ""}`);
  }
}

// ---- Kelola akun (memanggil Edge Function "kelola-akun", khusus admin) ----
export interface AdminUser { id: string; email: string; created_at: string; last_sign_in_at?: string }
async function fn(action: string, payload: object = {}) {
  const r = await fetch(`${URL_}/functions/v1/kelola-akun`, {
    method: "POST", body: JSON.stringify({ action, ...payload }),
    headers: { apikey: KEY!, Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Permintaan gagal. Pastikan Edge Function sudah dipasang.");
  return j;
}
export const listUsers = async (): Promise<AdminUser[]> => (await fn("list")).users;
export const createUser = (email: string, password: string) => fn("create", { email, password });
export const deleteUser = (id: string) => fn("delete", { id });
export const resetPassword = (id: string, password: string) => fn("reset", { id, password });
