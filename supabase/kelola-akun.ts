// Edge Function "kelola-akun": dipakai halaman Kelola di aplikasi. Hanya admin yang boleh memanggil.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer /i, "");
  const { data: { user }, error } = await sb.auth.getUser(token);
  if (error || !user || !/^admin[.@]/i.test(user.email || "")) return json({ error: "Hanya admin yang boleh mengelola akun." }, 403);

  const b = await req.json().catch(() => ({}));
  if (b.action === "list") {
    const { data, error: e } = await sb.auth.admin.listUsers({ perPage: 200 });
    if (e) return json({ error: e.message }, 500);
    return json({ users: data.users.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at })) });
  }
  if (b.action === "create") {
    if (!b.email || String(b.password || "").length < 8) return json({ error: "Email dan kata sandi (min. 8) wajib diisi." }, 400);
    const { error: e } = await sb.auth.admin.createUser({ email: b.email, password: b.password, email_confirm: true });
    return e ? json({ error: e.message }, 400) : json({ ok: true });
  }
  if (b.action === "delete") {
    if (b.id === user.id) return json({ error: "Tidak bisa menghapus akun sendiri." }, 400);
    const { error: e } = await sb.auth.admin.deleteUser(b.id);
    return e ? json({ error: e.message }, 400) : json({ ok: true });
  }
  if (b.action === "reset") {
    if (String(b.password || "").length < 8) return json({ error: "Kata sandi minimal 8 karakter." }, 400);
    const { error: e } = await sb.auth.admin.updateUserById(b.id, { password: b.password });
    return e ? json({ error: e.message }, 400) : json({ ok: true });
  }
  return json({ error: "Aksi tidak dikenal." }, 400);
});
