import { useEffect, useMemo, useRef } from "react";
import { motion, easeOut } from "framer-motion";
import { Chart, registerables } from "chart.js";
import type { Case } from "../../types";
import { DISEASE_CONFIG } from "../../constants/config";

Chart.register(...registerables);

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: easeOut },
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

const W700 = 700 as const;
function buildChartOptions(_mode?: string) {
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index" as const, intersect: false },
    plugins: {
      legend: { position: "bottom" as const, labels: { usePointStyle:true, pointStyle:"circle" as const, padding:14, font:{ family:"'Sansation',sans-serif",size:11,weight:W700 } } },
      tooltip: { backgroundColor:"#562F00", titleFont:{ family:"'Sansation',sans-serif",weight:W700,size:12 }, bodyFont:{ family:"'Roboto',sans-serif",size:11 }, padding:10, cornerRadius:10 },
    },
    scales: {
      x: { grid:{display:false}, ticks:{ font:{family:"'Sansation',sans-serif",weight:W700} } },
      y: { beginAtZero:true, grid:{ color:"rgba(86,47,0,0.07)" }, ticks:{ font:{family:"'Sansation',sans-serif",weight:W700} } },
    },
  };
}

const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

function buildTrend(cases: Case[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: BULAN[d.getMonth()] };
  });
  const datasets = Object.entries(DISEASE_CONFIG).map(([k, cfg]) => ({
    label: cfg.name,
    data: months.map(m => cases.filter(c => c.penyakit === k && (c.tanggal || "").slice(0, 7) === m.key).length),
    borderColor: cfg.color, backgroundColor: cfg.color + "26", tension: 0.35, fill: false, borderWidth: 3,
    pointBackgroundColor: cfg.color, pointBorderColor: "#FFFDF1", pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 7,
  }));
  return { labels: months.map(m => m.label), datasets };
}

const Empty = ({ text }: { text: string }) => (
  <div style={{ height:240,display:"flex",alignItems:"center",justifyContent:"center",textAlign:"center",color:"var(--brown-55)",fontSize:".9rem",border:"1.5px dashed var(--brown-30)",borderRadius:14,padding:20 }}>{text}</div>
);

export function StatsSection({ cases, desc }: Props) {
  const trenRef = useRef<HTMLCanvasElement>(null);
  const pieRef  = useRef<HTMLCanvasElement>(null);
  const trenChart = useRef<Chart | null>(null);
  const pieChart  = useRef<Chart | null>(null);

  const trend = useMemo(() => buildTrend(cases), [cases]);
  const comp = useMemo(() => {
    const prop: Record<string, number> = {};
    Object.keys(DISEASE_CONFIG).forEach(k => { prop[k] = 0; });
    cases.forEach(c => { if (prop[c.penyakit] !== undefined) prop[c.penyakit]++; });
    return prop;
  }, [cases]);
  const hasTrend = trend.datasets.some(d => d.data.some(n => n > 0));
  const hasData = cases.length > 0;

  useEffect(() => {
    if (hasTrend && trenRef.current) {
      trenChart.current = new Chart(trenRef.current, { type:"line", data:trend, options:buildChartOptions("line") });
    }
    if (hasData && pieRef.current) {
      pieChart.current = new Chart(pieRef.current, {
        type:"doughnut",
        data: {
          labels: Object.keys(comp).map(k => DISEASE_CONFIG[k].name),
          datasets: [{ data:Object.values(comp), backgroundColor:Object.keys(comp).map(k=>DISEASE_CONFIG[k].color), borderColor:"#FFFDF1", borderWidth:3, hoverOffset:10 }],
        },
        options: { responsive:true, maintainAspectRatio:false, cutout:"60%",
          plugins:{ legend:{ position:"bottom" as const, labels:{ usePointStyle:true, pointStyle:"rectRounded" as const, padding:12, font:{family:"'Sansation',sans-serif",size:11,weight:W700} } },
          tooltip:{ backgroundColor:"#562F00", padding:10, cornerRadius:10, titleFont:{family:"'Sansation',sans-serif",weight:W700,size:12}, bodyFont:{family:"'Roboto',sans-serif",size:11} } } },
      });
    }
    return () => { trenChart.current?.destroy(); pieChart.current?.destroy(); trenChart.current = null; pieChart.current = null; };
  }, [trend, comp, hasTrend, hasData]);

  // Rincian per RT: satu baris untuk setiap RT yang memiliki kasus.
  const DKEYS = ["dbd", "diarep", "tbc", "hipertensi", "ispa"] as const;
  const rtMap = new Map<string, { kel: string; rt: string; n: Record<string, number> }>();
  cases.forEach(c => {
    if (!c.rt || !(DKEYS as readonly string[]).includes(c.penyakit)) return;
    const key = `${c.kel ?? ""}|${c.rt}`;
    if (!rtMap.has(key)) rtMap.set(key, { kel: c.kel ?? "-", rt: c.rt, n: { dbd: 0, diarep: 0, tbc: 0, hipertensi: 0, ispa: 0 } });
    rtMap.get(key)!.n[c.penyakit]++;
  });
  const rtRows = [...rtMap.values()].sort((x, y) => x.kel.localeCompare(y.kel) || Number(x.rt) - Number(y.rt));
  const sumOf = (r: { n: Record<string, number> }) => DKEYS.reduce((t, k) => t + r.n[k], 0);
  const colTotals = DKEYS.map(k => rtRows.reduce((t, r) => t + r.n[k], 0));

  return (
    <section id="statistik" style={{ padding:"80px 0" }}>
      <div style={{ maxWidth:1200,margin:"0 auto",padding:"0 24px" }}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={headerVariants}
        style={{ marginBottom:40 }}
      >
        <div>
          <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--peach)",fontSize:".75rem",fontWeight:700,padding:"6px 14px",borderRadius:99,marginBottom:12 }}>Data Terintegrasi</span>
          <h2 style={{ fontSize:"clamp(1.6rem,2vw + .8rem,2.4rem)" }}>Statistik &amp; Tren <em style={{ fontStyle:"normal",color:"var(--orange)" }}>Kesehatan</em></h2>
          <p style={{ color:"var(--brown-55)",maxWidth:"54ch",fontSize:".95rem",marginTop:8 }}>{desc}</p>
        </div>
      </motion.div>

      <div style={{ display:"grid",gridTemplateColumns:"minmax(0,1.4fr) minmax(0,1fr)",gap:24,marginBottom:24 }} className="grid-cols-1 lg:grid-cols-2">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={cardVariants}
          custom={0}
          style={{ background:"var(--cream)",borderRadius:"var(--radius-md)",padding:24,border:"1px solid var(--brown-14)",boxShadow:"0 8px 24px var(--brown-08)",minWidth:0 }}
        >
          <h3 style={{ fontSize:"1rem",marginBottom:16 }}>Tren Kasus 6 Bulan Terakhir</h3>
          {hasTrend ? <div style={{ position:"relative",width:"100%",height:240,overflow:"hidden" }}><canvas ref={trenRef} /></div> : <Empty text="Belum ada kasus dalam 6 bulan terakhir." />}
        </motion.div>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={cardVariants}
          custom={1}
          style={{ background:"var(--cream)",borderRadius:"var(--radius-md)",padding:24,border:"1px solid var(--brown-14)",boxShadow:"0 8px 24px var(--brown-08)",minWidth:0 }}
        >
          <h3 style={{ fontSize:"1rem",marginBottom:16 }}>Komposisi Penyakit</h3>
          {hasData ? <div style={{ position:"relative",width:"100%",height:240,overflow:"hidden" }}><canvas ref={pieRef} /></div> : <Empty text="Belum ada data kasus." />}
        </motion.div>
      </div>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={cardVariants}
        custom={2}
        style={{ background:"var(--cream)",borderRadius:"var(--radius-md)",padding:24,border:"1px solid var(--brown-14)",boxShadow:"0 8px 24px var(--brown-08)",overflowX:"auto" }}
      >
        <h3 style={{ fontSize:"1rem",marginBottom:4 }}>Rincian per RT</h3>
        <p style={{ fontSize:".72rem",color:"var(--brown-45)",marginBottom:16 }}>Jumlah kasus di setiap RT (hanya RT yang memiliki kasus). Sebaran visual seluruh 72 RT ada pada peta interaktif di atas.</p>
        <table style={{ width:"100%",borderCollapse:"collapse",fontFamily:"var(--font-body)" }}>
          <thead>
            <tr style={{ background:"var(--peach)" }}>
              {["Kelurahan","RT","DBD","Diare","TBC","Hipertensi","ISPA","TOTAL"].map(h => (
                <th key={h} style={{ padding:"10px 14px",textAlign:"center",fontSize:".75rem",fontFamily:"var(--font-display)",fontWeight:700,color:"var(--brown)",whiteSpace:"nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rtRows.map(r => (
              <tr key={r.kel + r.rt} style={{ borderBottom:"1px solid var(--brown-08)" }}>
                <td style={{ padding:"10px 14px",textAlign:"left",fontFamily:"var(--font-display)",fontWeight:700,whiteSpace:"nowrap" }}>{r.kel}</td>
                <td style={{ padding:"10px 14px",textAlign:"center",fontFamily:"var(--font-display)",fontWeight:700,whiteSpace:"nowrap" }}>RT {r.rt}</td>
                {DKEYS.map(k => (
                  <td key={k} style={{ padding:"10px 14px",textAlign:"center" }}>
                    {r.n[k] > 0 ? <span style={{ display:"inline-block",minWidth:26,padding:"2px 10px",borderRadius:99,background:DISEASE_CONFIG[k].color,color:k==="dbd"||k==="tbc"?"var(--brown)":"var(--cream)",fontWeight:700,fontSize:".8rem" }}>{r.n[k]}</span> : <span style={{ color:"var(--brown-30)" }}>0</span>}
                  </td>
                ))}
                <td style={{ padding:"10px 14px",textAlign:"center",fontWeight:700,fontFamily:"var(--font-display)",color:"var(--brown)" }}>{sumOf(r)}</td>
              </tr>
            ))}
            {rtRows.length === 0 ? (
              <tr><td colSpan={8} style={{ padding:"22px 14px",textAlign:"center",color:"var(--brown-55)",fontSize:".88rem" }}>Belum ada data kasus.</td></tr>
            ) : (
              <tr style={{ background:"var(--peach)" }}>
                <td colSpan={2} style={{ padding:"10px 14px",textAlign:"left",fontFamily:"var(--font-display)",fontWeight:700 }}>TOTAL</td>
                {colTotals.map((t, i) => <td key={i} style={{ padding:"10px 14px",textAlign:"center",fontWeight:700,fontFamily:"var(--font-display)" }}>{t}</td>)}
                <td style={{ padding:"10px 14px",textAlign:"center",fontWeight:700,fontFamily:"var(--font-display)" }}>{colTotals.reduce((a, b) => a + b, 0)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </motion.div>
      </div>
    </section>
  );
}

interface Props { cases: Case[]; desc?: string; }
