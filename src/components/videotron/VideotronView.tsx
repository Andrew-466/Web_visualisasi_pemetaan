import { useEffect, useState } from "react";
import type { Case, UserSession } from "../../types";
import { DISEASE_CONFIG, STATUS_CONFIG } from "../../constants/config";
import { VideotronMap } from "../map/VideotronMap";
import { useClock } from "../../hooks/useClock";
import { formatDate } from "../../utils/format";

interface Props {
  cases: Case[];
  session: UserSession | null;
  onExit: () => void;
  marquee: string;
}

export function VideotronView({ cases, session, onExit, marquee }: Props) {
  const clock = useClock();
  const [today] = useState(() => new Date().toLocaleDateString("id-ID",{ weekday:"long", year:"numeric", month:"long", day:"numeric" }));
  const [ticker, setTicker] = useState(0);

  // Rotate through disease highlights every 5s
  useEffect(() => {
    const id = setInterval(() => setTicker((t: number) => (t + 1) % (cases.filter((c) => c.status === "aktif").length || 1)), 5000);
    return () => clearInterval(id);
  }, [cases]);

  // Stats
  const aktif  = cases.filter(c=>c.status==="aktif").length;
  const sembuh = cases.filter(c=>c.status==="sembuh").length;
  const pantau = cases.filter(c=>c.status==="pantau").length;

  // Ringkasan per RT. Ruang panel terbatas, jadi yang tampil adalah RT dengan kasus terbanyak.
  const rtMap = new Map<string, { kel: string; rt: string; n: Record<string, number>; total: number }>();
  cases.forEach(c => {
    if (!c.rt) return;
    const key = `${c.kel ?? ""}|${c.rt}`;
    if (!rtMap.has(key)) rtMap.set(key, { kel: c.kel ?? "", rt: c.rt, n: {}, total: 0 });
    const r = rtMap.get(key)!;
    r.n[c.penyakit] = (r.n[c.penyakit] || 0) + 1;
    r.total++;
  });
  const rtSorted = [...rtMap.values()].sort((x, y) => y.total - x.total || x.kel.localeCompare(y.kel) || Number(x.rt) - Number(y.rt));
  const RT_SHOWN = 8;
  const rtTop = rtSorted.slice(0, RT_SHOWN);
  const maxTotal = Math.max(1, ...rtSorted.map(v => v.total));

  // Active cases for rotating display
  const activeCases = cases.filter(c=>c.status==="aktif");
  const spotlightCase = activeCases[ticker % (activeCases.length||1)];

  return (
    <div style={{ position:"fixed",inset:0,zIndex:9000,display:"flex",flexDirection:"column",background:"#0a0a0a",color:"var(--cream)",fontFamily:"var(--font-body)" }}>

      {/* Top bar */}
      <div style={{ background:"var(--brown)",padding:"10px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0 }}>
        <div style={{ display:"flex",alignItems:"center",gap:16 }}>
          <svg width="32" height="32" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="14" fill="#FF9644"/><path d="M14 34 L32 18 L50 34" stroke="#562F00" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/><line x1="32" y1="30" x2="32" y2="48" stroke="#562F00" strokeWidth="5" strokeLinecap="round"/><line x1="24" y1="38" x2="40" y2="38" stroke="#562F00" strokeWidth="5" strokeLinecap="round"/></svg>
          <div>
            <strong style={{ fontFamily:"var(--font-display)",fontSize:"1rem",display:"block" }}>PETA SEBARAN KASUS — PUSKESMAS HARAPAN BARU &amp; RAPAK DALAM</strong>
            <span style={{ fontSize:".72rem",color:"var(--peach)" }}>Kel. Harapan Baru &amp; Rapak Dalam — Kec. Loa Janan Ilir, Kota Samarinda, Kalimantan Timur</span>
          </div>
        </div>
        <div style={{ display:"flex",alignItems:"center",gap:20 }}>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontFamily:"var(--font-display)",fontSize:"1.4rem",letterSpacing:"0.04em",lineHeight:1 }}>{clock}</div>
            <div style={{ fontSize:".68rem",color:"var(--peach)",marginTop:2 }}>{today}</div>
          </div>
          <button onClick={onExit}
            style={{ background:"rgba(255,253,241,.15)",border:"1px solid rgba(255,253,241,.3)",borderRadius:8,padding:"8px 14px",color:"var(--cream)",fontWeight:700,fontSize:".78rem",cursor:"pointer",fontFamily:"var(--font-body)" }}>
            ✕ Keluar
          </button>
        </div>
      </div>

      {/* Main content — left map, right info */}
      <div style={{ flex:1,display:"grid",gridTemplateColumns:"1.15fr 1fr",overflow:"hidden",gap:2,background:"#1a1208" }}>

        {/* LEFT: Live Map */}
        <div style={{ position:"relative",overflow:"hidden" }}>
          <VideotronMap cases={cases} />
          {/* Overlay stats */}
          <div style={{ position:"absolute",top:16,left:16,zIndex:500,display:"flex",gap:10 }}>
            {[
              { label:"Aktif",  num:aktif,  bg:"#FF9644",fg:"#562F00" },
              { label:"Sembuh", num:sembuh, bg:"#562F00",fg:"#FFCE99" },
              { label:"Pantau", num:pantau, bg:"#FFCE99",fg:"#562F00" },
            ].map(s=>(
              <div key={s.label} style={{ background:s.bg,color:s.fg,borderRadius:10,padding:"8px 16px",boxShadow:"0 8px 20px rgba(0,0,0,.35)" }}>
                <div style={{ fontFamily:"var(--font-display)",fontSize:"1.4rem",fontWeight:700,lineHeight:1 }}>{s.num}</div>
                <div style={{ fontSize:".68rem",fontWeight:700,marginTop:2 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {/* Live pulse */}
          <div style={{ position:"absolute",bottom:16,left:16,zIndex:500,display:"flex",alignItems:"center",gap:8,background:"rgba(0,0,0,.55)",backdropFilter:"blur(6px)",borderRadius:99,padding:"8px 16px" }}>
            <span style={{ width:10,height:10,borderRadius:"50%",background:"#FF9644",display:"inline-block",boxShadow:"0 0 0 3px rgba(255,150,68,.35),0 0 0 6px rgba(255,150,68,.15)" }} />
            <span style={{ fontSize:".72rem",color:"var(--cream)",fontWeight:700 }}>LIVE — {cases.length} titik terpantau</span>
          </div>
        </div>

        {/* RIGHT: Info Panel */}
        <div style={{ display:"flex",flexDirection:"column",overflow:"hidden",background:"#150e05" }}>
          {/* Spotlight kasus aktif */}
          {spotlightCase && (
            <div style={{ padding:"20px 24px",borderBottom:"1px solid rgba(255,206,153,.12)",flexShrink:0 }}>
              <div style={{ fontSize:".68rem",fontWeight:700,color:"var(--orange)",letterSpacing:".06em",marginBottom:10,fontFamily:"var(--font-display)" }}>KASUS AKTIF TERBARU</div>
              <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                <div style={{ width:40,height:40,borderRadius:10,background:DISEASE_CONFIG[spotlightCase.penyakit].color,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:".72rem",color:"var(--brown)",fontFamily:"var(--font-display)",flexShrink:0 }}>
                  {DISEASE_CONFIG[spotlightCase.penyakit].short}
                </div>
                <div>
                  <strong style={{ display:"block",fontSize:".95rem" }}>{spotlightCase.nama}</strong>
                  <span style={{ fontSize:".75rem",color:"var(--peach)" }}>{DISEASE_CONFIG[spotlightCase.penyakit].name} · RT {spotlightCase.rt} · {spotlightCase.kel ?? ""} · {formatDate(spotlightCase.tanggal)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Sebaran per RT */}
          <div style={{ padding:"16px 24px 12px",borderBottom:"1px solid rgba(255,206,153,.12)",flexShrink:0 }}>
            <div style={{ fontSize:".68rem",fontWeight:700,color:"var(--orange)",letterSpacing:".06em",marginBottom:12,fontFamily:"var(--font-display)" }}>
              SEBARAN PER RT{rtSorted.length > RT_SHOWN ? ` (${RT_SHOWN} TERBANYAK)` : ""}
            </div>
            <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
              {rtTop.map(r => (
                <div key={r.kel + r.rt} style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <span style={{ fontFamily:"var(--font-display)",fontWeight:700,fontSize:".75rem",color:"var(--peach)",width:74,flexShrink:0,whiteSpace:"nowrap" }}>
                    {r.kel.startsWith("Harapan") ? "HB" : "RD"} · RT {r.rt}
                  </span>
                  <div style={{ flex:1,height:8,background:"rgba(255,206,153,.12)",borderRadius:99,overflow:"hidden" }}>
                    <div style={{ height:"100%",width:`${Math.round((r.total/maxTotal)*100)}%`,background:"var(--orange)",borderRadius:99,transition:"width 1s ease" }} />
                  </div>
                  <span style={{ fontFamily:"var(--font-display)",fontWeight:700,fontSize:".78rem",width:24,textAlign:"right",flexShrink:0 }}>{r.total}</span>
                  <div style={{ display:"flex",gap:5,flexShrink:0,flexWrap:"wrap",justifyContent:"flex-end",width:140 }}>
                    {Object.entries(r.n).map(([k, v]) => DISEASE_CONFIG[k] && (
                      <span key={k} style={{ display:"inline-flex",alignItems:"center",gap:4,fontSize:".62rem",background:"rgba(255,206,153,.85)",color:"var(--brown)",padding:"1px 7px",borderRadius:99,fontWeight:700 }}>
                        <i style={{ width:6,height:6,borderRadius:"50%",background:DISEASE_CONFIG[k].color,display:"inline-block" }} />
                        {DISEASE_CONFIG[k].short} {v}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {rtSorted.length === 0 && <div style={{ fontSize:".78rem",opacity:.55 }}>Belum ada kasus tercatat.</div>}
              {rtSorted.length > RT_SHOWN && <div style={{ fontSize:".68rem",color:"var(--peach)",opacity:.6 }}>+ {rtSorted.length - RT_SHOWN} RT lainnya</div>}
            </div>
          </div>

          {/* All active cases list */}
          <div style={{ flex:1,overflow:"auto",padding:"12px 24px" }}>
            <div style={{ fontSize:".68rem",fontWeight:700,color:"var(--orange)",letterSpacing:".06em",marginBottom:12,fontFamily:"var(--font-display)" }}>DAFTAR KASUS AKTIF ({aktif})</div>
            {activeCases.map((c,i)=>(
              <div key={c.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:"1px solid rgba(255,206,153,.08)" }}>
                <span style={{ fontSize:".68rem",color:"var(--peach)",opacity:.5,width:20,flexShrink:0 }}>{i+1}.</span>
                <div style={{ width:6,height:6,borderRadius:"50%",background:DISEASE_CONFIG[c.penyakit].color,flexShrink:0 }} />
                <div style={{ flex:1,minWidth:0 }}>
                  <strong style={{ display:"block",fontSize:".82rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{c.nama}</strong>
                  <span style={{ fontSize:".68rem",color:"var(--peach)",opacity:.6 }}>{DISEASE_CONFIG[c.penyakit].name} · RT {c.rt} · {c.kel ?? ""}</span>
                </div>
                <span style={{ fontSize:".68rem",color:"var(--peach)",opacity:.5,flexShrink:0 }}>{formatDate(c.tanggal)}</span>
              </div>
            ))}
            {activeCases.length===0&&<div style={{ padding:"20px 0",textAlign:"center",opacity:.5,fontSize:".85rem" }}>Tidak ada kasus aktif.</div>}
          </div>

          {/* Disease summary footer */}
          <div style={{ padding:"14px 24px",borderTop:"1px solid rgba(255,206,153,.12)",flexShrink:0,display:"flex",gap:10,flexWrap:"wrap" }}>
            {Object.entries(DISEASE_CONFIG).map(([k,v])=>{
              const count = cases.filter(c=>c.penyakit===k).length;
              return (
                <div key={k} style={{ display:"flex",alignItems:"center",gap:6 }}>
                  <span style={{ width:8,height:8,borderRadius:"50%",background:v.color,flexShrink:0 }} />
                  <span style={{ fontSize:".7rem",color:"var(--peach)" }}>{v.name}: <strong style={{ color:"var(--cream)" }}>{count}</strong></span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom marquee */}
      <div style={{ background:"var(--orange)",color:"var(--brown)",padding:"9px 0",overflow:"hidden",flexShrink:0 }}>
        <div style={{ display:"flex",gap:0,whiteSpace:"nowrap" }} className="animate-marquee">
          <span style={{ paddingRight:"4rem",fontWeight:700,fontSize:".82rem",fontFamily:"var(--font-display)" }}>{marquee}</span>
          <span style={{ paddingRight:"4rem",fontWeight:700,fontSize:".82rem",fontFamily:"var(--font-display)" }}>{marquee}</span>
        </div>
      </div>
    </div>
  );
}

