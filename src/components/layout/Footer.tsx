import type { SiteContent } from "../../types";

export function Footer({ about, contact }: { about: string; contact: SiteContent["contact"] }) {
  return (
    <footer style={{ background: "var(--brown)", color: "var(--peach)", padding: "48px 0 24px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", gap: 32, marginBottom: 36 }}
          className="grid-cols-1 md:grid-cols-3">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <svg width="32" height="32" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="14" fill="#FFCE99"/><path d="M14 34 L32 18 L50 34" stroke="#562F00" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/><line x1="32" y1="30" x2="32" y2="48" stroke="#562F00" strokeWidth="5" strokeLinecap="round"/><line x1="24" y1="38" x2="40" y2="38" stroke="#562F00" strokeWidth="5" strokeLinecap="round"/></svg>
              <strong style={{ fontFamily: "var(--font-display)", color: "var(--cream)", fontSize: "1rem" }}>Portal Harapan Baru</strong>
            </div>
            <p style={{ color: "var(--peach)", fontSize: ".875rem", maxWidth: 280, margin: 0 }}>
              {about}
            </p>
          </div>
          <div>
            <h4 style={{ color: "var(--cream)", fontSize: ".875rem", marginBottom: 14, fontFamily: "var(--font-display)" }}>Jelajahi</h4>
            {[["Beranda","beranda"],["Peta Sebaran","peta"],["Layanan","layanan"],["Edukasi","edukasi"],["Kontak","kontak"]].map(([l,id]) => (
              <a key={l} href={`#${id}`}
                style={{ display: "block", padding: "5px 0", color: "var(--peach)", fontSize: ".875rem" }}
                onMouseOver={e => (e.currentTarget.style.color = "var(--orange)")}
                onMouseOut={e => (e.currentTarget.style.color = "var(--peach)")}
              >{l}</a>
            ))}
          </div>
          <div>
            <h4 style={{ color: "var(--cream)", fontSize: ".875rem", marginBottom: 14, fontFamily: "var(--font-display)" }}>Kontak</h4>
            <p style={{ color: "var(--peach)", fontSize: ".875rem", margin: "0 0 8px" }}>{contact.alamat}</p>
            <p style={{ color: "var(--peach)", fontSize: ".875rem", margin: "0 0 8px" }}>{contact.telepon}</p>
            <p style={{ color: "var(--peach)", fontSize: ".875rem", margin: 0 }}>{contact.surel}</p>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,253,241,.15)", paddingTop: 20, fontSize: ".78rem", color: "rgba(255,253,241,.6)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span>© 2026 UPTD Puskesmas Harapan Baru — Kecamatan Loa Janan Ilir, Kota Samarinda.</span>
          <span>Portal Informasi Kesehatan Berbasis Web.</span>
        </div>
      </div>
    </footer>
  );
}
