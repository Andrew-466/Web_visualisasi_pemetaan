import { useEffect, useRef } from "react";
import type { Case, SiteContent } from "../../types";
import gsap from "gsap";


interface Props {
  cases: Case[];
  content: SiteContent["hero"];
  onViewMap: () => void;
}

export function HeroSection({ cases, content, onViewMap }: Props) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const btnRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  const aktif = cases.filter(c => c.status === "aktif").length;
  const sembuh = cases.filter(c => c.status === "sembuh").length;
  const rtCount = new Set(cases.map(c => `${c.kel || "-"}-RT ${c.rt}`)).size;

  // Animasi masuk. gsap.context + revert() wajib: di React StrictMode (dev) efek berjalan dua kali,
  // dan gsap.from tanpa revert membaca opacity 0 dari putaran pertama sebagai nilai akhir (teks hilang).
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        [badgeRef.current, titleRef.current, descRef.current, btnRef.current, statsRef.current],
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.15, clearProps: "opacity,transform" },
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <section id="beranda" style={{ padding: "64px 0 96px", position: "relative", overflow: "hidden" }}>
      {/* Background blobs */}
      <div style={{ position:"absolute",top:-80,right:-80,width:400,height:400,borderRadius:"50%",background:"var(--peach)",opacity:.3,pointerEvents:"none" }} />
      <div style={{ position:"absolute",bottom:-40,left:-60,width:300,height:300,borderRadius:"50%",background:"var(--orange)",opacity:.1,pointerEvents:"none" }} />

      <div style={{ maxWidth:1200,margin:"0 auto",padding:"0 24px",display:"grid",gridTemplateColumns:"1.1fr .9fr",gap:40,alignItems:"center" }}
        className="grid-cols-1 md:grid-cols-2">
        <div>
          <div ref={badgeRef} style={{ display:"inline-flex",alignItems:"center",gap:8,background:"var(--peach)",borderRadius:99,padding:"8px 16px 8px 10px",fontSize:".78rem",fontWeight:700,marginBottom:22 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--brown)" strokeWidth="2"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            {content.badge}
          </div>
          <h1 ref={titleRef} style={{ fontSize:"clamp(2rem,2vw + 1.2rem,3.2rem)",maxWidth:"14ch",marginBottom:16,lineHeight:1.12 }}>
            {content.titleBefore} <em style={{ fontStyle:"normal",color:"var(--orange)" }}>{content.titleHighlight}</em> {content.titleAfter}
          </h1>
          <p ref={descRef} style={{ fontSize:"1.05rem",color:"var(--brown-55)",maxWidth:"44ch",marginBottom:28 }}>
            {content.desc}
          </p>
          <div ref={btnRef} style={{ display:"flex",gap:12,flexWrap:"wrap" }}>
            <button onClick={onViewMap}
              style={{ background:"var(--orange)",border:"2px solid var(--orange)",color:"var(--brown)",padding:"13px 24px",borderRadius:14,fontWeight:700,fontSize:".9rem",cursor:"pointer",display:"flex",alignItems:"center",gap:8,fontFamily:"var(--font-body)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 12-9 12S3 17 3 10a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              Lihat Peta Sebaran
            </button>
            <a href="#layanan" style={{ background:"transparent",border:"2px solid var(--brown)",color:"var(--brown)",padding:"13px 24px",borderRadius:14,fontWeight:700,fontSize:".9rem",display:"inline-flex",alignItems:"center" }}>
              Lihat Layanan
            </a>
          </div>

          {/* Quick stats */}
          <div ref={statsRef} style={{ display:"flex",gap:24,marginTop:36,paddingTop:24,borderTop:"1px solid var(--brown-08)" }}>
            {[
              { num: cases.length, label: "Kasus Tercatat" },
              { num: aktif,        label: "Aktif" },
              { num: sembuh,       label: "Sembuh" },
              { num: rtCount,      label: "RT dengan Kasus" },
            ].map((s,i) => (
              <div key={i}>
                <div style={{ fontFamily:"var(--font-display)",fontSize:"clamp(1.4rem,2vw,2rem)",fontWeight:700,color:"var(--orange)",lineHeight:1 }}>{s.num}</div>
                <div style={{ fontSize:".75rem",color:"var(--brown-55)",marginTop:4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Visual panel */}
        <div style={{ position:"relative",height:340 }} className="hidden md:block">
          <div style={{ position:"absolute",inset:"8% 4%",background:"var(--peach)",borderRadius:"62% 38% 55% 45% / 48% 45% 55% 52%",opacity:.8 }} />
          <div className="float-y" style={{ position:"absolute",right:0,top:"6%",background:"var(--cream)",border:"1px solid var(--brown-14)",borderRadius:"var(--radius-md)",padding:"18px 20px",boxShadow:"0 20px 40px var(--brown-14)",display:"flex",alignItems:"center",gap:14,minWidth:210 }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FF9644" strokeWidth="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
            <div>
              <div style={{ fontFamily:"var(--font-display)",fontSize:"1.6rem",color:"var(--orange)",lineHeight:1 }}>{cases.length}</div>
              <div style={{ fontSize:".72rem",color:"var(--brown-55)" }}>titik data kesehatan</div>
            </div>
          </div>
          <div className="float-y" style={{ animationDelay:"1s",position:"absolute",left:"-4%",bottom:"2%",background:"var(--brown)",color:"var(--cream)",borderRadius:"var(--radius-md)",padding:"16px 20px",minWidth:200,boxShadow:"0 20px 40px var(--brown-30)" }}>
            <div style={{ display:"flex",alignItems:"center",gap:6,fontSize:".72rem",color:"var(--peach)",marginBottom:4 }}>
              <span style={{ width:8,height:8,borderRadius:"50%",background:"var(--orange)",display:"inline-block" }} />
              Peta langsung (live)
            </div>
            <strong style={{ fontFamily:"var(--font-display)",fontSize:".95rem" }}>Diperbarui petugas Puskesmas</strong>
          </div>
          {/* Decorative puskesmas icon */}
          <svg style={{ position:"absolute",left:"14%",top:"35%",width:"55%",opacity:.6 }} viewBox="0 0 220 120" fill="none">
            <path d="M20 80 C20 55 45 30 80 30 C115 30 170 45 200 70 L198 82 C155 98 55 98 20 80Z" fill="#FF9644" opacity=".5"/>
            <rect x="88" y="18" width="8" height="20" fill="#562F00"/>
            <path d="M96 20 L118 30 L96 40Z" fill="#FFFDF1" stroke="#562F00" strokeWidth="2"/>
          </svg>
        </div>
      </div>
    </section>
  );
}
