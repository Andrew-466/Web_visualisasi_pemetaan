import { useState } from "react";
import type { SiteContent } from "../../types";

export function ContactSection({ hours, contact, desc }: { hours: SiteContent["hours"]; contact: SiteContent["contact"]; desc?: string }) {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <section id="kontak" style={{ padding:"80px 0" }}>
      <div style={{ maxWidth:1200,margin:"0 auto",padding:"0 24px" }}>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"start" }} className="grid-cols-1 md:grid-cols-2">
          {/* Info */}
          <div>
            <span style={{ display:"inline-block",background:"var(--brown)",color:"var(--peach)",fontSize:".75rem",fontWeight:700,padding:"6px 14px",borderRadius:99,marginBottom:16 }}>Jadwal &amp; Kontak</span>
            <h2 style={{ fontSize:"clamp(1.5rem,2vw,.8rem + 2.4rem)",marginBottom:8 }}>Kunjungi atau <em style={{ fontStyle:"normal",color:"var(--orange)" }}>hubungi kami</em></h2>
            <p style={{ color:"var(--brown-55)",maxWidth:"54ch",fontSize:".95rem",marginBottom:24 }}>{desc}</p>
            <div style={{ display:"flex",flexDirection:"column",gap:0 }}>
              {hours.map((r, i) => (
                <div key={i} style={{ display:"grid",gridTemplateColumns:"120px 1fr",gap:12,padding:"14px 0",borderBottom:"1px dashed var(--brown-30)" }}>
                  <span style={{ fontWeight:700,fontFamily:"var(--font-display)" }}>{r.day}</span>
                  <span style={{ color:"var(--brown-55)" }}>{r.time}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop:28,background:"var(--cream)",borderRadius:"var(--radius-md)",padding:24,border:"1px solid var(--brown-14)",boxShadow:"0 8px 20px var(--brown-08)" }}>
              {[
                { icon:"📍", label:"Alamat",  val:contact.alamat },
                { icon:"📞", label:"Telepon", val:contact.telepon },
                { icon:"✉️", label:"Surel",   val:contact.surel },
              ].map(r => (
                <div key={r.label} style={{ display:"flex",gap:12,alignItems:"flex-start",marginBottom:16 }}>
                  <span style={{ fontSize:"1.2rem",marginTop:2 }}>{r.icon}</span>
                  <div><strong style={{ display:"block",fontSize:".85rem" }}>{r.label}</strong><span style={{ fontSize:".85rem",color:"var(--brown-55)" }}>{r.val}</span></div>
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <div style={{ background:"var(--cream)",borderRadius:"var(--radius-lg)",padding:32,border:"1px solid var(--brown-14)",boxShadow:"0 16px 40px var(--brown-14)" }}>
            <h3 style={{ marginBottom:20 }}>Kirim Pesan</h3>
            {sent ? (
              <div style={{ background:"var(--peach)",borderRadius:"var(--radius-md)",padding:20,textAlign:"center" }}>
                <div style={{ fontSize:"1.5rem",marginBottom:8 }}>✅</div>
                <strong>Terima kasih! Pesan Anda telah diterima.</strong>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display:"flex",flexDirection:"column",gap:14 }}>
                {[
                  { label:"Nama Lengkap", type:"text", placeholder:"Contoh: Budi Santoso" },
                  { label:"No. HP / WhatsApp", type:"tel", placeholder:"08xx-xxxx-xxxx" },
                ].map(f => (
                  <label key={f.label} style={{ display:"flex",flexDirection:"column",gap:6 }}>
                    <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>{f.label}</span>
                    <input type={f.type} placeholder={f.placeholder} required
                      style={{ padding:"12px 14px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".9rem" }} />
                  </label>
                ))}
                <label style={{ display:"flex",flexDirection:"column",gap:6 }}>
                  <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>Keperluan</span>
                  <select style={{ padding:"12px 14px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".9rem" }}>
                    {["Pilih...","Janji temu dokter","Konsultasi kesehatan","Keluhan layanan","Lainnya"].map(o=><option key={o}>{o}</option>)}
                  </select>
                </label>
                <label style={{ display:"flex",flexDirection:"column",gap:6 }}>
                  <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>Pesan</span>
                  <textarea rows={4} placeholder="Tulis pesan Anda..."
                    style={{ padding:"12px 14px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".9rem",resize:"vertical" }} />
                </label>
                <button type="submit"
                  style={{ background:"var(--orange)",border:"none",color:"var(--brown)",padding:"14px 24px",borderRadius:12,fontWeight:700,fontSize:".9rem",cursor:"pointer",marginTop:4,display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"var(--font-body)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                  Kirim Pesan
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
