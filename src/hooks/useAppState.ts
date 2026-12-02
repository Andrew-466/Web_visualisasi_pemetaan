import { useState, useCallback, useEffect } from "react";
import type { Case, UserSession, AppView, SiteContent } from "../types";
import { homeView, loadLocalContent, saveLocalContent, parseContent } from "../data/siteContent";
import { loadSession, loadCases, saveCases, saveSession, clearSession, loadSettings, saveSettings } from "../utils/storage";
import { STAFF_CREDS, VT_DEFAULTS, EMAIL_DOMAIN } from "../constants/config";
import { BACKEND_ON, fetchCases, signIn, signOut, hasToken, insertCase, updateCase, deleteCaseApi, fetchSetting, saveSetting } from "../lib/api";

const POLL_MS = 30_000;

export function useAppState() {
  // Pulihkan sesi saat halaman di-refresh; sesi tanpa token Supabase dianggap kedaluwarsa.
  const [session, setSession] = useState<UserSession | null>(() => {
    const s = loadSession();
    if (s && BACKEND_ON && !hasToken()) { clearSession(); return null; }
    return s;
  });
  // Staf yang sudah login langsung kembali ke halamannya (bukan beranda publik) setelah refresh.
  const [view, setView] = useState<AppView>(() => homeView(session));
  const [content, setContent] = useState<SiteContent>(loadLocalContent);
  const [cases, setCases] = useState<Case[]>(() => (BACKEND_ON ? [] : loadCases()));
  const [marquee, setMarquee] = useState<string>(() => loadSettings(VT_DEFAULTS).marquee);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "error" } | null>(null);

  const showToast = useCallback((msg: string, type: "ok" | "error" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const reload = useCallback(() => {
    if (!BACKEND_ON) return;
    fetchCases().then(setCases).catch(() => {});
    fetchSetting("marquee").then(v => { if (v) setMarquee(v); }).catch(() => {});
    fetchSetting("konten").then(v => { if (v) setContent(parseContent(v)); }).catch(() => {});
  }, []);

  // Mode online: ambil data dari database, lalu segarkan otomatis (peta publik & videotron ikut berubah).
  useEffect(() => {
    if (!BACKEND_ON) return;
    reload();
    const t = setInterval(reload, POLL_MS);
    const onVis = () => { if (document.visibilityState === "visible") reload(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [reload]);

  const startSession = (s: UserSession) => {
    saveSession(s);
    setSession(s);
    setView(homeView(s));
  };

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    if (BACKEND_ON) {
      const u = username.trim().toLowerCase();
      // Cukup nama (mis. "siti", "vt.layar", "admin.budi"); domain ditambahkan otomatis. Email lengkap tetap bisa.
      const email = u.includes("@") ? u : `${u}@${EMAIL_DOMAIN}`;
      if (!(await signIn(email, password).catch(() => false))) return false;
      // Akun dengan email berawalan "vt" otomatis menjadi operator videotron.
      const role = /^admin[.@]/.test(email) ? "admin" : /^vt[.@]/.test(email) ? "videotron" : "nurse";
      const name = { admin: "Admin Puskesmas", videotron: "Operator Videotron", nurse: "Petugas Puskesmas" }[role];
      startSession({ user: email, name, role, time: Date.now() });
      return true;
    }
    const cred = STAFF_CREDS[username.toLowerCase().trim()];
    if (!cred || cred.pass !== password) return false;
    startSession({ user: username, name: cred.name, role: cred.role, time: Date.now() });
    return true;
  }, []);

  const saveMarquee = useCallback(async (text: string) => {
    if (BACKEND_ON) await saveSetting("marquee", text); else saveSettings({ marquee: text });
    setMarquee(text);
  }, []);

  const saveContent = useCallback(async (c: SiteContent) => {
    if (BACKEND_ON) await saveSetting("konten", JSON.stringify(c)); else saveLocalContent(c);
    setContent(c);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    signOut();
    setSession(null);
    setView("public");
  }, []);

  const updateCases = useCallback((updated: Case[]) => {
    setCases(updated);
    if (!BACKEND_ON) saveCases(updated);
  }, []);

  const persist = useCallback((next: (prev: Case[]) => Case[], remote: () => Promise<void>) => {
    setCases(prev => { const n = next(prev); if (!BACKEND_ON) saveCases(n); return n; });
    if (BACKEND_ON) remote().catch((e: Error) => { showToast(e.message, "error"); reload(); });
  }, [showToast, reload]);

  const addCase = useCallback((c: Case) => persist(p => [c, ...p], () => insertCase(c)), [persist]);
  const editCase = useCallback((u: Case) => persist(p => p.map(c => (c.id === u.id ? u : c)), () => updateCase(u)), [persist]);
  const deleteCase = useCallback((id: number) => persist(p => p.filter(c => c.id !== id), () => deleteCaseApi(id)), [persist]);

  return {
    view, setView,
    session,
    cases, updateCases, addCase, editCase, deleteCase,
    toast, showToast,
    marquee, saveMarquee,
    content, saveContent,
    login, logout,
    isStaff: !!session,
    isVideotronRole: session?.role === "videotron",
  };
}
