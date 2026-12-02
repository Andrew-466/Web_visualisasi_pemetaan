import { useEffect, useState } from "react";
import { motion, easeOut } from "framer-motion";
import type { SiteContent } from "../../types";

type Article = SiteContent["articles"][number];

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: easeOut },
  },
  hover: {
    y: -5,
    boxShadow: "0 16px 40px var(--brown-14)",
    transition: { duration: 0.25, ease: easeOut },
  },
};

const headerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: easeOut },
  },
};

const safeUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : u.trim() ? `https://${u.trim()}` : "");

export function EduSection({ articles, desc }: { articles: SiteContent["articles"]; desc?: string }) {
  const [open, setOpen] = useState<Article | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  return (
    <section id="edukasi" style={{ padding:"80px 0",background:"var(--peach)" }}>
      <div style={{ maxWidth:1200,margin:"0 auto",padding:"0 24px" }}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={headerVariants}
        style={{ marginBottom:40 }}
      >
        <div>
          <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--peach)",fontSize:".75rem",fontWeight:700,padding:"6px 14px",borderRadius:99,marginBottom:12 }}>Edukasi</span>
          <h2 style={{ fontSize:"clamp(1.6rem,2vw + .8rem,2.4rem)" }}>Bacaan kesehatan <em style={{ fontStyle:"normal",color:"var(--orange)" }}>warga</em></h2>
          <p style={{ color:"var(--brown-55)",maxWidth:"54ch",fontSize:".95rem",marginTop:8 }}>{desc}</p>
        </div>
      </motion.div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20 }} className="grid-cols-1 md:grid-cols-2">
        {articles.map((a,i) => {
          const link = safeUrl(a.url);
          const hasBody = a.body.trim().length > 0;
          return (
            <motion.div
              key={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={cardVariants}
              custom={i}
              whileHover="hover"
              style={{
                background:"var(--cream)",borderRadius:"var(--radius-md)",overflow:"hidden",
                border:"1px solid var(--brown-14)",display:"flex",flexDirection:"column",
              }}
            >
              <div style={{ height:a.image ? 180 : (i===0?120:80),background:["var(--orange)","var(--peach)","var(--brown)","var(--cream)"][i % 4],display:"flex",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden" }}>
                {a.image ? (
                  <img src={a.image} alt={a.title} loading="lazy" style={{ width:"100%",height:"100%",objectFit:"cover",display:"block" }} />
                ) : (
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" opacity={.4}>
                    <circle cx="24" cy="24" r="20" fill={i%2?"var(--brown)":"var(--cream)"}/>
                    <path d="M24 14 28 20 35 21 30 27 31 34 24 30 17 34 18 27 13 21 20 20Z" fill={i%2?"var(--peach)":"var(--orange)"}/>
                  </svg>
                )}
                {a.tag && <span style={{ position:"absolute",top:12,left:14,background:"var(--brown)",color:"var(--cream)",fontSize:".68rem",fontWeight:700,padding:"4px 10px",borderRadius:99 }}>{a.tag}</span>}
              </div>
              <div style={{ padding:"18px 20px 20px",flex:1,display:"flex",flexDirection:"column",justifyContent:"space-between" }}>
                <div>
                  <h3 style={{ fontSize:i===0?"1.05rem":".95rem",marginBottom:6 }}>{a.title}</h3>
                  {a.desc && <p style={{ fontSize:".85rem",color:"var(--brown-55)",margin:0 }}>{a.desc}</p>}
                </div>
                {(link || hasBody) && (
                  <div style={{ display:"flex",justifyContent:"flex-end",marginTop:12 }}>
                    {link ? (
                      <a href={link} target="_blank" rel="noopener noreferrer" style={{ fontSize:".8rem",fontWeight:700,color:"var(--orange)" }}>Baca →</a>
                    ) : (
                      <button onClick={() => setOpen(a)} style={{ background:"none",border:"none",padding:0,cursor:"pointer",fontSize:".8rem",fontWeight:700,color:"var(--orange)",fontFamily:"var(--font-body)" }}>Baca →</button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
      </div>

      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="edu-modal"
          data-lenis-prevent
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
        >
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            className="edu-modal-card"
            onClick={e => e.stopPropagation()}
          >
            <button className="edu-modal-close" onClick={() => setOpen(null)} aria-label="Tutup">✕</button>
            {open.image && <img src={open.image} alt={open.title} style={{ width:"100%",maxHeight:300,objectFit:"cover",display:"block" }} />}
            <div className="edu-modal-body">
              {open.tag && <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--cream)",fontSize:".7rem",fontWeight:700,padding:"4px 12px",borderRadius:99,marginBottom:10 }}>{open.tag}</span>}
              <h3 style={{ fontSize:"1.35rem",margin:"0 0 14px" }}>{open.title}</h3>
              {open.body.split(/\n\s*\n/).map((p, k) => <p key={k}>{p.trim()}</p>)}
            </div>
          </motion.div>
        </motion.div>
      )}
    </section>
  );
}
