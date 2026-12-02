import { lazy, Suspense, useMemo, useState } from "react";
import type { Case } from "../../types";
import { aggregateCases, aggregateByDisease, type CaseFilter } from "../../data/rtCounts";
// Kode peta (OpenLayers) besar: dimuat terpisah agar bagian halaman lain tampil lebih dulu.
const PublicMap = lazy(() => import("../map/PublicMap").then((m) => ({ default: m.PublicMap })));

interface Props { cases: Case[]; desc: string; }

export function MapSection({ cases, desc }: Props) {
  const [diseases, setDiseases] = useState<Set<string>>(() => new Set(["dbd", "diarep", "tbc", "hipertensi", "ispa"]));
  const [status, setStatus] = useState("all");
  const [days, setDays] = useState(30);
  const filter: CaseFilter = useMemo(() => ({ diseases, status, days }), [diseases, status, days]);
  const counts = useMemo(() => aggregateCases(cases, filter), [cases, filter]);
  const breakdown = useMemo(() => aggregateByDisease(cases, filter), [cases, filter]);
  const maxCount = Math.max(1, ...Object.values(counts));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const sel = { padding: "8px 12px", borderRadius: 10, border: "1px solid var(--brown-55)", background: "#fff", fontSize: ".85rem" } as const;
  return (
    <section id="peta" style={{ padding: "80px 0", background: "var(--peach)" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px" }}>
        <div style={{ marginBottom: 40 }}>
          <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--peach)",fontSize:".75rem",fontWeight:700,padding:"6px 14px",borderRadius:99,marginBottom:12,fontFamily:"var(--font-display)" }}>
            Peta Interaktif
          </span>
          <h2 style={{ fontSize:"clamp(1.6rem,2vw + .8rem,2.4rem)",marginBottom:8 }}>
            Sebaran kasus kesehatan <em style={{ fontStyle:"normal",color:"var(--orange)" }}>Kelurahan Harapan Baru &amp; Rapak Dalam</em>
          </h2>
          <p style={{ color:"var(--brown-55)",maxWidth:"54ch",fontSize:".95rem" }}>
            {desc}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <select style={sel} value={days} onChange={e => setDays(Number(e.target.value))}>
            <option value={7}>7 hari terakhir</option>
            <option value={30}>30 hari terakhir</option>
            <option value={90}>90 hari terakhir</option>
            <option value={0}>Semua waktu</option>
          </select>
          <span style={{ alignSelf: "center", fontSize: ".75rem", color: "var(--brown-55)" }}>
            Data diperbarui otomatis
          </span>
        </div>
        <Suspense fallback={<div style={{ height: 540, borderRadius: "var(--radius-lg)", background: "var(--peach)", display: "grid", placeItems: "center", color: "var(--brown-55)", fontSize: ".9rem" }}>Memuat peta…</div>}>
        <PublicMap cases={[]} onFilterChange={(d, st) => { setDiseases(d); setStatus(st); }} counts={counts} breakdown={breakdown} maxCount={maxCount} height="540px" />
        </Suspense>
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 12, fontSize: ".75rem" }}>
          <span>Sedikit</span>
          {["#FDE68A", "#FDBA74", "#FB923C", "#EA580C", "#991B1B"].map(c => <i key={c} style={{ width: 28, height: 12, background: c, display: "inline-block" }} />)}
          <span>Banyak</span>
        </div>
        {top.length > 0 && (
          <p style={{ marginTop: 12, fontSize: ".85rem" }}>
            <strong>RT dengan kasus terbanyak:</strong> {top.map(([k, n]) => `${k.replace("HB-", "Harapan Baru ").replace("RD-", "Rapak Dalam ")} (${n})`).join(" · ")}
          </p>
        )}
        <p style={{ marginTop:14,fontSize:".75rem",color:"var(--brown-55)",maxWidth:"70ch" }}>
          <strong>Catatan:</strong> Titik lokasi Puskesmas menggunakan alamat resmi. Jumlah kasus per RT, tanpa identitas pasien.
        </p>
      </div>
    </section>
  );
}
