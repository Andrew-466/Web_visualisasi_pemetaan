import { lazy, Suspense, useEffect } from "react";
import Lenis from "lenis";
import { setLenis } from "./lib/smoothScroll";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAppState } from "./hooks/useAppState";
import { Navbar }          from "./components/layout/Navbar";
import { Toast }           from "./components/ui/Toast";
const LoginView = lazy(() => import("./components/auth/LoginView").then((m) => ({ default: m.LoginView })));
const NurseDashboard = lazy(() => import("./components/nurse/NurseDashboard").then((m) => ({ default: m.NurseDashboard })));
const AdminPanel = lazy(() => import("./components/admin/AdminPanel").then((m) => ({ default: m.AdminPanel })));
const VideotronView = lazy(() => import("./components/videotron/VideotronView").then((m) => ({ default: m.VideotronView })));
import { homeView } from "./data/siteContent";
import { PublicView }      from "./views/PublicView";

export default function App() {
  const {
    view, setView,
    session,
    cases, addCase, editCase, deleteCase, marquee, saveMarquee, content, saveContent,
    toast, showToast,
    login, logout,
  } = useAppState();

  // Handle URL params on mount (mode videotron hanya untuk yang sudah login)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "videotron" && session) setView("videotron");
  }, []);

  // Lenis smooth scroll (hanya di halaman publik; dashboard dan panel admin punya area scroll sendiri).
  // Lenis menggulung window biasa, jadi ScrollTrigger cukup di-update dari event scroll Lenis,
  // tanpa scrollerProxy.
  useEffect(() => {
    if (view !== "public") return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ duration: 1.1, wheelMultiplier: 1, touchMultiplier: 1.5 });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      setLenis(null);
      lenis.destroy();
    };
  }, [view]);

  return (
    <>
      {/* Navbar — only shown in public view */}
      <Navbar view={view} session={session} onNav={setView} onLogout={logout} />

      {/* Views. Dashboard, videotron, dan admin dimuat terpisah (membawa OpenLayers) agar halaman publik ringan. */}
      <Suspense fallback={<div style={{ minHeight: "60vh", display: "grid", placeItems: "center", color: "var(--brown-55)" }}>Memuat…</div>}>
      {view === "public" && (
        <PublicView cases={cases} content={content} onNav={setView} />
      )}

      {view === "login" && (
        <LoginView
          onLogin={(u, p) => login(u, p)}
          onBack={() => setView("public")}
        />
      )}

      {view === "admin" && session?.role === "admin" && (
        <AdminPanel
          session={session}
          cases={cases}
          content={content}
          onSaveContent={saveContent}
          marquee={marquee}
          onSaveMarquee={saveMarquee}
          onEditCase={editCase}
          onDeleteCase={deleteCase}
          showToast={showToast}
          onViewSite={() => setView("public")}
          onLogout={logout}
        />
      )}

      {view === "nurse" && session && session.role !== "admin" && (
        <NurseDashboard
          cases={cases}
          session={session}
          onAdd={addCase}
          onEdit={editCase}
          onLogout={logout}
          showToast={showToast}
        />
      )}

      {view === "videotron" && session && (
        <VideotronView
          cases={cases}
          session={session}
          onExit={() => {
            try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
            // Operator videotron hanya punya satu layar: keluar berarti logout.
            if (session?.role === "videotron") logout();
            else setView(homeView(session));
          }}
          marquee={marquee}
        />
      )}

      </Suspense>

      {/* Toast notification */}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </>
  );
}
