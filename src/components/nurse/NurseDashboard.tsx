import { useState } from "react";
import type { Case, UserSession } from "../../types";
import { DISEASE_CONFIG, STATUS_CONFIG } from "../../constants/config";
import { NurseMap } from "../map/NurseMap";
import { formatDate, formatWaktu, namaPetugas } from "../../utils/format";
import { exportMonthExcel, rtKeyOf } from "../../utils/exportExcel";
import { RT_LABEL_POSITION, batasRT } from "../../data/mapData";

interface Props {
  cases: Case[];
  session: UserSession;
  onAdd: (c: Case) => void;
  onEdit: (c: Case) => void;
  onLogout: () => void;
  showToast: (msg: string, type?: "ok" | "error") => void;
}

type FilterState = { search: string; disease: string; status: string; rw: string };

export function NurseDashboard({ cases, session, onAdd, onEdit, onLogout, showToast }: Props) {
  const [selectedRt, setSelectedRt] = useState<string | null>(null);
  const [exportMonth, setExportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [editId, setEditId] = useState<number | null>(null);
  const [editBase, setEditBase] = useState<string | null>(null); // waktu ubah terakhir saat formulir dibuka
  const [form, setForm] = useState({ usia:"", penyakit:"dbd", status:"aktif", tanggal:new Date().toISOString().slice(0,10) });
  const [filters, setFilters] = useState<FilterState>({ search:"", disease:"all", status:"all", rw:"all" });
  const [tab, setTab] = useState<"map"|"table">("map");

  const resetForm = () => {
    setForm({ usia:"", penyakit:"dbd", status:"aktif", tanggal:new Date().toISOString().slice(0,10) });
    setSelectedRt(null);
    setEditId(null);
    setEditBase(null);
  };

  const loadForEdit = (c: Case) => {
    setEditId(c.id);
    setEditBase(c.diubah_pada ?? null);
    setForm({ usia:String(c.usia), penyakit:c.penyakit, status:c.status, tanggal:c.tanggal });
    setSelectedRt(rtKeyOf(c));
    setTab("map");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRt) { showToast("Klik sebuah RT di peta terlebih dahulu.", "error"); return; }
    if (!form.usia) { showToast("Isi usia pasien.", "error"); return; }
    // Cegah menimpa perubahan perawat lain tanpa sadar.
    if (editId !== null) {
      const cur = cases.find(x => x.id === editId);
      if (!cur) { showToast("Data ini sudah dihapus admin.", "error"); resetForm(); return; }
      if (cur.diubah_pada && cur.diubah_pada !== editBase && cur.diubah_oleh && cur.diubah_oleh !== session.user) {
        if (!confirm(`Data ini baru diubah oleh ${namaPetugas(cur.diubah_oleh)} (${formatWaktu(cur.diubah_pada)}).\n\nSimpan perubahan Anda dan menimpanya?`)) return;
      }
    }
    const id = editId ?? Date.now();
    const pos = RT_LABEL_POSITION[selectedRt] ?? batasRT[selectedRt].coords[0];
    const record: Case = {
      id,
      nama: `Kasus #${id}`,
      usia: parseInt(form.usia, 10),
      rt: selectedRt.replace(/^..-RT /, ""),
      rw: "-",
      kel: selectedRt.startsWith("HB") ? "Harapan Baru" : "Rapak Dalam",
      penyakit: form.penyakit as Case["penyakit"],
      status: form.status as Case["status"],
      tanggal: form.tanggal,
      lat: pos[0], lng: pos[1],
    };

    if (editId !== null) {
      onEdit(record);
      showToast(`Data ${record.nama} diperbarui.`);
    } else {
      onAdd(record);
      showToast(`Data ${record.nama} ditambahkan.`);
    }
    resetForm();
  };

  const handleRtPick = (key: string) => {
    if (key.includes("?")) { showToast("RT ini belum diberi nama di peta (lengkapi di QGIS).", "error"); return; }
    setSelectedRt(key);
  };

  const filteredCases = cases.filter(c => {
    if (filters.search && !`${c.kel} rt ${c.rt}`.toLowerCase().includes(filters.search.toLowerCase())) return false;
    if (filters.disease !== "all" && c.penyakit !== filters.disease) return false;
    if (filters.status !== "all" && c.status !== filters.status) return false;
    if (filters.rw !== "all" && (c.kel || "") !== filters.rw) return false;
    return true;
  }).sort((a,b)=>b.id-a.id);

  const aktif = cases.filter(c=>c.status==="aktif").length;
  const sembuh = cases.filter(c=>c.status==="sembuh").length;
  const pantau = cases.filter(c=>c.status==="pantau").length;

  const inputStyle: React.CSSProperties = { padding:"10px 12px",borderRadius:10,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".85rem",width:"100%" };
  const labelStyle: React.CSSProperties = { display:"flex",flexDirection:"column",gap:5 };
  const labelSpanStyle: React.CSSProperties = { fontSize:".72rem",fontWeight:700,letterSpacing:".02em" };

  return (
    <div style={{ minHeight:"100vh",background:"var(--peach)" }}>
      {/* Header */}
      <div style={{ background:"var(--brown)",color:"var(--cream)",padding:"14px 0" }}>
        <div style={{ maxWidth:1280,margin:"0 auto",padding:"0 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12 }}>
          <div style={{ display:"flex",alignItems:"center",gap:12 }}>
            <div style={{ width:38,height:38,borderRadius:"50%",background:"var(--orange)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--font-display)",fontWeight:700,fontSize:"1.1rem",color:"var(--brown)" }}>
              {session.name.charAt(0)}
            </div>
            <div>
              <strong style={{ display:"block",fontSize:".9rem" }}>{session.name}</strong>
              <span style={{ fontSize:".7rem",color:"var(--peach)" }}>Petugas Puskesmas Harapan Baru</span>
            </div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:12 }}>
            <button onClick={() => setTab(t=>t==="map"?"table":"map")}
              style={{ background:"var(--orange)",border:"none",borderRadius:99,padding:"9px 18px",fontWeight:700,fontSize:".82rem",color:"var(--brown)",cursor:"pointer",fontFamily:"var(--font-body)" }}>
              {tab==="map"?"Lihat Tabel":"Lihat Peta"}
            </button>
            <button onClick={onLogout}
              style={{ background:"var(--peach)",border:"none",borderRadius:99,padding:"9px 18px",fontWeight:700,fontSize:".82rem",color:"var(--brown)",cursor:"pointer",fontFamily:"var(--font-body)" }}>
              Keluar
            </button>
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div style={{ maxWidth:1280,margin:"0 auto",padding:"20px 24px 0" }}>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14 }} className="grid-cols-2 md:grid-cols-4">
          {[{ label:"Total Kasus",num:cases.length,bg:"var(--brown)",fg:"var(--cream)" },
            { label:"Aktif",     num:aktif,   bg:"var(--orange)",fg:"var(--brown)" },
            { label:"Sembuh",    num:sembuh,  bg:"var(--peach)",fg:"var(--brown)" },
            { label:"Pantau",    num:pantau,  bg:"var(--cream)",fg:"var(--brown)" }].map(s => (
            <div key={s.label} style={{ background:s.bg,borderRadius:"var(--radius-md)",padding:"18px 20px",boxShadow:"0 8px 20px var(--brown-08)" }}>
              <div style={{ fontFamily:"var(--font-display)",fontSize:"1.8rem",fontWeight:700,color:s.fg,lineHeight:1 }}>{s.num}</div>
              <div style={{ fontSize:".78rem",color:s.fg,opacity:.75,marginTop:4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main layout */}
      <div style={{ maxWidth:1280,margin:"16px auto 0",padding:"0 24px 40px",display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:20,alignItems:"start" }}
        className="grid-cols-1 lg:grid-cols-dash">
        {/* Left: Map or Table */}
        <div style={{ background:"var(--cream)",borderRadius:"var(--radius-lg)",overflow:"hidden",boxShadow:"0 16px 40px var(--brown-14)" }}>
          {tab === "map" ? (
            <div style={{ height:520,position:"relative" }}>
              <NurseMap cases={cases} selectedRt={selectedRt} onRtPick={handleRtPick} />
              <div style={{ position:"absolute",top:12,left:12,zIndex:410,background:"var(--cream-70)",backdropFilter:"blur(6px)",padding:"8px 14px",borderRadius:99,fontSize:".72rem",fontWeight:700,fontFamily:"var(--font-display)" }}>
                {selectedRt ? `${selectedRt.replace("HB-","").replace("RD-","")} dipilih — isi formulir` : "Klik sebuah RT di peta"}
              </div>
            </div>
          ) : (
            <div style={{ padding:20 }}>
              <div style={{ display:"flex",gap:10,marginBottom:14,flexWrap:"wrap" }}>
                <input placeholder="Cari RT…" value={filters.search} onChange={e=>setFilters(f=>({...f,search:e.target.value}))} style={{ ...inputStyle,maxWidth:180 }} />
                {[["disease","Penyakit",["all","dbd","diarep","tbc","hipertensi","ispa"]],
                  ["status","Status",["all","aktif","sembuh","pantau"]],
                  ["rw","Kelurahan",["all","Harapan Baru","Rapak Dalam"]]].map(([k,l,opts])=>(
                  <select key={String(k)} value={(filters as Record<string,string>)[String(k)]} onChange={e=>setFilters(f=>({...f,[String(k)]:e.target.value}))}
                    style={{ ...inputStyle,maxWidth:140 }}>
                    {(opts as string[]).map(o=><option key={o} value={o}>{o==="all"?`Semua ${l}`:o}</option>)}
                  </select>
                ))}
              </div>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%",borderCollapse:"collapse",fontSize:".82rem" }}>
                  <thead><tr style={{ background:"var(--peach)" }}>
                    {["#","Kelurahan","Usia","RT","Penyakit","Status","Tanggal","Aksi"].map(h=>(
                      <th key={h} style={{ padding:"9px 12px",textAlign:"left",fontFamily:"var(--font-display)",fontWeight:700,fontSize:".72rem",color:"var(--brown)",whiteSpace:"nowrap" }}>{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {filteredCases.map(c=>(
                      <tr key={c.id} style={{ borderBottom:"1px solid var(--brown-08)" }}>
                        <td style={{ padding:"9px 12px",opacity:.55 }}>#{c.id}</td>
                        <td style={{ padding:"9px 12px",fontWeight:700 }}>{c.kel}</td>
                        <td style={{ padding:"9px 12px" }}>{c.usia}</td>
                        <td style={{ padding:"9px 12px" }}>{c.rt}</td>
                        <td style={{ padding:"9px 12px" }}>
                          <span style={{ background:DISEASE_CONFIG[c.penyakit].color,color:["diarep","hipertensi"].includes(c.penyakit)?"var(--cream)":"var(--brown)",padding:"2px 8px",borderRadius:99,fontSize:".7rem",fontWeight:700 }}>
                            {DISEASE_CONFIG[c.penyakit].name}
                          </span>
                        </td>
                        <td style={{ padding:"9px 12px" }}><span className={`status-${c.status}`}>{STATUS_CONFIG[c.status].label}</span></td>
                        <td style={{ padding:"9px 12px",whiteSpace:"nowrap" }}>{formatDate(c.tanggal)}</td>
                        <td style={{ padding:"9px 12px" }}>
                          <div style={{ display:"flex",gap:6 }}>
                            <button onClick={()=>loadForEdit(c)} style={{ width:28,height:28,borderRadius:7,border:"1px solid var(--brown-30)",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--brown)" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredCases.length===0&&<tr><td colSpan={8} style={{ padding:"32px",textAlign:"center",color:"var(--brown-55)" }}>Tidak ada data.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right: Form */}
        <div style={{ background:"var(--cream)",borderRadius:"var(--radius-lg)",padding:24,boxShadow:"0 16px 40px var(--brown-14)" }}>
          <h3 style={{ marginBottom:4 }}>{editId!==null?"Perbarui Data Kasus":"Tambah Data Kasus"}</h3>
          <p style={{ fontSize:".8rem",color:"var(--brown-55)",marginBottom:18 }}>
            {tab==="map"?"Klik sebuah RT di peta, lalu lengkapi formulir (tanpa nama pasien).":"Isi formulir untuk menambah data baru."}
          </p>
          {selectedRt && (
            <div style={{ background:"var(--peach)",borderRadius:10,padding:"8px 14px",fontSize:".8rem",marginBottom:14,display:"flex",justifyContent:"space-between" }}>
              <span>RT dipilih</span>
              <strong>{selectedRt.replace("HB-","").replace("RD-","")} · {selectedRt.startsWith("HB") ? "Harapan Baru" : "Rapak Dalam"}</strong>
            </div>
          )}
          <form onSubmit={handleSubmit} style={{ display:"flex",flexDirection:"column",gap:12 }}>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
              <label style={labelStyle}><span style={labelSpanStyle}>Usia</span>
                <input type="number" min={0} max={120} value={form.usia} onChange={e=>setForm(f=>({...f,usia:e.target.value}))} required style={inputStyle} />
              </label>
              <label style={labelStyle}><span style={labelSpanStyle}>Tanggal</span>
                <input type="date" value={form.tanggal} onChange={e=>setForm(f=>({...f,tanggal:e.target.value}))} required style={inputStyle} />
              </label>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
              <label style={labelStyle}><span style={labelSpanStyle}>Penyakit</span>
                <select value={form.penyakit} onChange={e=>setForm(f=>({...f,penyakit:e.target.value}))} style={inputStyle}>
                  {Object.entries(DISEASE_CONFIG).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}
                </select>
              </label>
              <label style={labelStyle}><span style={labelSpanStyle}>Status</span>
                <select value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))} style={inputStyle}>
                  {Object.entries(STATUS_CONFIG).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
                </select>
              </label>
            </div>
            <div style={{ display:"flex",gap:10,marginTop:4 }}>
              <button type="submit" disabled={tab==="map"&&!selectedRt}
                style={{ flex:1,background:tab==="map"&&!selectedRt?"rgba(86,47,0,.3)":"var(--orange)",border:"none",color:"var(--brown)",padding:"12px",borderRadius:12,fontWeight:700,fontSize:".88rem",cursor:tab==="map"&&!selectedRt?"not-allowed":"pointer",fontFamily:"var(--font-body)" }}>
                {editId!==null?"Perbarui":"Simpan Data"}
              </button>
              {editId!==null&&<button type="button" onClick={resetForm} style={{ padding:"12px 18px",borderRadius:12,border:"2px solid var(--brown-30)",background:"transparent",fontWeight:700,fontSize:".88rem",color:"var(--brown)",cursor:"pointer",fontFamily:"var(--font-body)" }}>Batal</button>}
            </div>
          </form>

          <div style={{ marginTop:20,padding:14,borderRadius:12,background:"var(--peach)" }}>
            <strong style={{ display:"block",fontSize:".85rem",marginBottom:8 }}>Ekspor Data ke Excel</strong>
            <div style={{ display:"flex",gap:8 }}>
              <input type="month" value={exportMonth} onChange={e=>setExportMonth(e.target.value)} style={{ ...inputStyle,flex:1 }} />
              <button type="button" onClick={()=>{ const r=exportMonthExcel(cases, exportMonth); showToast(`${r.total} kasus ${r.label} diekspor.`); }}
                style={{ background:"var(--brown)",border:"none",color:"var(--cream)",padding:"0 16px",borderRadius:12,fontWeight:700,fontSize:".82rem",cursor:"pointer" }}>Unduh Excel</button>
            </div>
            <span style={{ fontSize:".7rem",color:"var(--brown-55)" }}>Berisi ringkasan per RT, rekap per hari, dan daftar kasus bulan terpilih.</span>
          </div>

          {/* Recent entries */}
          <div style={{ marginTop:24 }}>
            <h4 style={{ fontSize:".9rem",marginBottom:12 }}>Kasus Terbaru</h4>
            {cases.slice().sort((a,b)=>b.id-a.id).slice(0,6).map(c=>(
              <div key={c.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px",borderRadius:10,border:"1px solid var(--brown-08)",marginBottom:8,background:"var(--cream)" }}>
                <span style={{ width:8,height:8,borderRadius:"50%",background:DISEASE_CONFIG[c.penyakit].color,flexShrink:0 }} />
                <div style={{ flex:1,minWidth:0 }}>
                  <strong style={{ display:"block",fontSize:".82rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{DISEASE_CONFIG[c.penyakit].name}</strong>
                  <span style={{ fontSize:".72rem",color:"var(--brown-55)" }}>{DISEASE_CONFIG[c.penyakit].name} · RT {c.rt} · {c.kel}</span>
                </div>
                <span className={`status-${c.status}`}>{STATUS_CONFIG[c.status].label}</span>
                <button onClick={()=>loadForEdit(c)} style={{ width:26,height:26,borderRadius:7,border:"1px solid var(--brown-30)",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--brown)" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
