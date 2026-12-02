import type Lenis from "lenis";

/** Ubah ke false bila gulir halus tetap diinginkan walau sistem pengguna meminta "kurangi gerakan". */
const RESPECT_REDUCED_MOTION = true;

let lenis: Lenis | null = null;
/** Didaftarkan dari App.tsx saat Lenis aktif (halaman publik). */
export const setLenis = (l: Lenis | null) => {
  lenis = l;
  console.info(`[gulir] Lenis ${l ? "aktif" : "nonaktif"}`);
};

/** Tinggi bar navbar sticky (tanpa menu mobile yang terbuka), agar judul bagian tidak tertutup. */
const navOffset = () => ((document.querySelector("[data-navbar-bar]") as HTMLElement | null)?.offsetHeight ?? 0) + 1;

const targetY = (id: string): number | null => {
  if (id === "beranda") return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - navOffset());
};

/**
 * Gulir halus ke elemen ber-id (tanpa "#"). Mengembalikan false bila elemen tidak ada.
 * Karena bagian di atas target bisa baru dimuat saat menggulir (mis. Statistik) dan menggeser posisi,
 * setelah selesai posisinya diperiksa ulang dan dikoreksi. Gulir manual pengguna membatalkan koreksi.
 */
export function scrollToId(id: string): boolean {
  if (targetY(id) === null) return false;
  const sistemKurangiGerakan = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reduce = RESPECT_REDUCED_MOTION && sistemKurangiGerakan;
  console.info(
    `[gulir] klik menu "${id}" | dari ${Math.round(window.scrollY)} ke ${Math.round(targetY(id)!)} | Lenis: ${lenis ? "aktif" : "TIDAK aktif"}` +
      ` | sistem 'kurangi gerakan': ${sistemKurangiGerakan ? "YA" : "tidak"}` +
      ` | cara: ${reduce ? "LONCAT langsung (sistem meminta kurangi gerakan)" : lenis ? "gulir halus (Lenis)" : "gulir halus (bawaan browser)"}`,
  );
  let cancelled = false;
  const cancel = () => { cancelled = true; };
  const evs = ["wheel", "touchstart", "keydown", "mousedown"] as const;
  evs.forEach((e) => window.addEventListener(e, cancel, { passive: true, once: true }));
  const finish = () => evs.forEach((e) => window.removeEventListener(e, cancel));

  const go = (to: number, tries: number) => {
    const done = () => {
      setTimeout(() => {
        if (cancelled) return finish();
        const t = targetY(id);
        if (t !== null && tries > 0 && Math.abs(t - window.scrollY) > 12) go(t, tries - 1);
        else finish();
      }, 400);
    };
    if (reduce) { window.scrollTo({ top: to }); return done(); }
    const duration = Math.min(1.8, Math.max(0.7, Math.abs(to - window.scrollY) / 1800));
    if (lenis) lenis.scrollTo(to, { duration, onComplete: done });
    else { window.scrollTo({ top: to, behavior: "smooth" }); setTimeout(done, duration * 1000); }
  };
  go(targetY(id)!, 3);
  return true;
}
