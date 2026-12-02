import { useState } from "react";
import { scrollToId } from "../../lib/smoothScroll";
import { homeView } from "../../data/siteContent";
import type { AppView } from "../../types";
import type { UserSession } from "../../types";

interface NavbarProps {
  view: AppView;
  session: UserSession | null;
  onNav: (view: AppView) => void;
  onLogout: () => void;
}

const BrandIcon = () => (
  <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
    <rect width="64" height="64" rx="14" fill="#562F00"/>
    <path d="M14 34 L32 18 L50 34" stroke="#FFCE99" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <line x1="32" y1="30" x2="32" y2="48" stroke="#FF9644" strokeWidth="5" strokeLinecap="round"/>
    <line x1="24" y1="38" x2="40" y2="38" stroke="#FF9644" strokeWidth="5" strokeLinecap="round"/>
  </svg>
);

export function Navbar({ view, session, onNav, onLogout }: NavbarProps) {
  const [open, setOpen] = useState(false);

  // Gulir halus ke bagian halaman (bukan loncat). Bila id tidak ada di halaman, biarkan perilaku bawaan tautan.
  const goTo = (e: React.MouseEvent, href: string) => {
    const id = href.replace("#", "");
    if (!document.getElementById(id)) return;
    e.preventDefault();
    scrollToId(id);
    history.replaceState(null, "", href);
    setOpen(false);
  };

  const navLinks = [
    { label: "Beranda",      href: "#beranda"  },
    { label: "Peta Sebaran", href: "#peta"     },
    { label: "Layanan",      href: "#layanan"  },
    { label: "Edukasi",      href: "#edukasi"  },
    { label: "Kontak",       href: "#kontak"   },
  ];

  const goDashboard = () => onNav(homeView(session));

  if (view !== "public") return null;

  return (
    <header
      style={{
        position: "sticky", top: 0, zIndex: 500,
        background: "var(--cream-70)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--brown-08)",
      }}
    >
      <div data-navbar-bar style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 24px", maxWidth: 1200, margin: "0 auto" }}>
        <a href="#beranda" onClick={e => goTo(e, "#beranda")} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
          <BrandIcon />
          <span style={{ fontFamily: "var(--font-display)" }}>
            <strong style={{ display: "block", color: "var(--brown)", fontSize: "1rem" }}>Harapan Baru</strong>
            <span style={{ fontSize: ".68rem", color: "var(--brown-55)", letterSpacing: ".03em" }}>Portal Kesehatan</span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav style={{ display: "flex", gap: 2, alignItems: "center" }} className="hidden lg:flex">
          {navLinks.map(l => (
            <a key={l.href} href={l.href} onClick={e => goTo(e, l.href)} style={{ padding: "9px 15px", borderRadius: 99, fontWeight: 500, fontSize: ".9rem", color: "var(--brown)", transition: "background .2s" }}
              onMouseOver={e => (e.currentTarget.style.background = "var(--peach)")}
              onMouseOut={e => (e.currentTarget.style.background = "transparent")}
            >{l.label}</a>
          ))}
          {session ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 8 }}>
              <span style={{ fontSize: ".82rem", color: "var(--brown-55)", fontWeight: 500 }}>{session.name.split(",")[0]}</span>
              <button onClick={goDashboard}
                style={{ background: "var(--orange)", border: "none", borderRadius: 99, padding: "9px 18px", fontWeight: 700, fontSize: ".85rem", color: "var(--brown)", cursor: "pointer" }}
              >{session.role === "videotron" ? "Videotron" : session.role === "admin" ? "Kelola" : "Dashboard"}</button>
              <button onClick={onLogout}
                style={{ background: "var(--peach)", border: "none", borderRadius: 99, padding: "9px 18px", fontWeight: 700, fontSize: ".85rem", color: "var(--brown)", cursor: "pointer" }}
              >Keluar</button>
            </div>
          ) : (
            <button onClick={() => onNav("login")}
              style={{ marginLeft: 8, background: "var(--brown)", border: "none", borderRadius: 99, padding: "10px 20px", color: "var(--cream)", fontWeight: 700, fontSize: ".85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Login Staf
            </button>
          )}
        </nav>

        {/* Mobile toggle */}
        <button onClick={() => setOpen(o => !o)} className="lg:hidden" style={{ background: "none", border: "none", padding: 6, cursor: "pointer" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--brown)" strokeWidth="2">
            {open ? <path d="M6 18L18 6M6 6l12 12"/> : <><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>}
          </svg>
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div style={{ background: "var(--cream)", borderTop: "1px solid var(--brown-08)", padding: "12px 24px 20px" }}>
          {navLinks.map(l => (
            <a key={l.href} href={l.href} onClick={e => goTo(e, l.href)}
              style={{ display: "block", padding: "12px 8px", borderBottom: "1px solid var(--brown-08)", color: "var(--brown)", fontWeight: 500 }}
            >{l.label}</a>
          ))}
          {session ? (<>
            <button onClick={() => { goDashboard(); setOpen(false); }}
              style={{ marginTop: 12, width: "100%", background: "var(--orange)", border: "none", borderRadius: 12, padding: "12px", fontWeight: 700, color: "var(--brown)", cursor: "pointer" }}
            >{session.role === "videotron" ? "Videotron" : session.role === "admin" ? "Kelola" : "Dashboard"}</button>
            <button onClick={() => { onLogout(); setOpen(false); }}
              style={{ marginTop: 12, width: "100%", background: "var(--peach)", border: "none", borderRadius: 12, padding: "12px", fontWeight: 700, color: "var(--brown)", cursor: "pointer" }}
            >Keluar ({session.name.split(",")[0]})</button></>
          ) : (
            <button onClick={() => { onNav("login"); setOpen(false); }}
              style={{ marginTop: 12, width: "100%", background: "var(--brown)", border: "none", borderRadius: 12, padding: "12px", fontWeight: 700, color: "var(--cream)", cursor: "pointer" }}
            >Login Staf</button>
          )}
        </div>
      )}
    </header>
  );
}
