import { motion, easeOut } from "framer-motion";
import type { SiteContent } from "../../types";

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: easeOut },
  },
  hover: {
    y: -5,
    boxShadow: "0 20px 40px var(--brown-14)",
    transition: { duration: 0.25, ease: easeOut },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.1, ease: easeOut },
  }),
};

export function ServicesSection({ items, desc }: { items: SiteContent["services"]; desc?: string }) {
  const services = items.map((x, i) => ({ ...x, num: String(i + 1).padStart(2, "0"), span: i % 3 === 0 ? 2 : undefined, dark: i === 0 }));
  return (
    <section id="layanan" style={{ padding: "80px 0" }}>
      <div style={{ maxWidth:1200,margin:"0 auto",padding:"0 24px" }}>
        <motion.div
          initial="hidden"
          animate="visible"
          variants={itemVariants}
          custom={0}
          style={{ marginBottom: 40 }}
        >
          <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--peach)",fontSize:".75rem",fontWeight:700,padding:"6px 14px",borderRadius:99,marginBottom:12 }}>Layanan</span>
          <h2 style={{ fontSize:"clamp(1.6rem,2vw + .8rem,2.4rem)" }}>Layanan kesehatan <em style={{ fontStyle:"normal",color:"var(--orange)" }}>yang tersedia</em></h2>
          <p style={{ color:"var(--brown-55)",maxWidth:"54ch",fontSize:".95rem",marginTop:8 }}>{desc}</p>
        </motion.div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gridAutoRows:170,gap:18 }} className="grid-svc">
          {services.map((s, i) => (
            <motion.div
              key={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={cardVariants}
              custom={i}
              whileHover="hover"
              style={{
                gridColumn: s.span ? `span ${s.span}` : undefined,
                background: s.dark ? "var(--brown)" : "var(--cream)",
                border:`1px solid ${s.dark?"transparent":"var(--brown-14)"}`,
                borderRadius:"var(--radius-md)",padding:24,
                display:"flex",flexDirection:"column",justifyContent:"space-between",
                cursor:"default",
              }}
            >
              <div style={{ fontSize:"2.5rem",fontFamily:"var(--font-display)",fontWeight:700,color:s.dark?"rgba(255,206,153,.3)":"rgba(86,47,0,.12)",lineHeight:1 }}>{s.num}</div>
              <div>
                <h3 style={{ fontSize:"1rem",margin:"0 0 6px",color:s.dark?"var(--cream)":"var(--brown)" }}>{s.title}</h3>
                <p style={{ fontSize:".85rem",margin:0,color:s.dark?"var(--peach)":"var(--brown-55)" }}>{s.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
