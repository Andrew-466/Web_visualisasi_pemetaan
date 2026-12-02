import { useState } from "react";
import { BACKEND_ON } from "../../lib/api";

interface Props {
  onLogin: (user: string, pass: string) => boolean | Promise<boolean>;
  onBack: () => void;
}

export function LoginView({ onLogin, onBack }: Props) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetUser, setResetUser] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!user.trim() || pass.length < 6) {
      setError("Nama pengguna dan kata sandi wajib diisi.");
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 400));
    const ok = await onLogin(user, pass);
    setLoading(false);
    if (!ok) setError("Nama pengguna atau kata sandi salah.");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!resetUser.trim()) {
      setError("Masukkan nama pengguna.");
      return;
    }
    setResetLoading(true);
    await new Promise(r => setTimeout(r, 400));
    setResetLoading(false);
    setResetMsg(`Permintaan reset kata sandi untuk "${resetUser}" telah diterima. Admin akan memprosesnya.`);
  };

  return (
    <div style={{ minHeight:"100vh",display:"grid",gridTemplateColumns:"1fr 1fr",background:"var(--brown)" }} className="grid-cols-1 md:grid-cols-2">
      {/* Visual side */}
      <div style={{ display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",padding:60,background:"radial-gradient(circle at 30% 20%,#6d3c00 0%,var(--brown) 60%)",textAlign:"center" }} className="hidden md:flex">
        <svg width="120" height="120" viewBox="0 0 64 64" fill="none" style={{ marginBottom:24 }}>
          <circle cx="32" cy="32" r="29" fill="#6d3c00"/>
          <path d="M14 34 L32 18 L50 34" stroke="#FFCE99" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="32" y1="30" x2="32" y2="48" stroke="#FF9644" strokeWidth="5" strokeLinecap="round"/>
          <line x1="24" y1="38" x2="40" y2="38" stroke="#FF9644" strokeWidth="5" strokeLinecap="round"/>
        </svg>
        <h2 style={{ color:"var(--cream)",fontSize:"clamp(1.4rem,2vw,2rem)",maxWidth:"14ch",margin:"0 0 16px",fontFamily:"var(--font-display)" }}>
          Dasbor peta untuk petugas Puskesmas
        </h2>
        <p style={{ color:"var(--peach)",maxWidth:"30ch",fontSize:".9rem" }}>
          Masuk untuk memperbarui data sebaran kasus kesehatan wilayah Harapan Baru secara langsung.
        </p>
        {!BACKEND_ON && (<div style={{ marginTop:32,padding:"16px 24px",background:"rgba(255,253,241,.08)",borderRadius:14,textAlign:"left",maxWidth:320 }}>
          <div style={{ fontSize:".72rem",color:"var(--peach)",fontWeight:700,marginBottom:10,fontFamily:"var(--font-display)" }}>AKUN DEMO</div>
          {[
            { user:"perawat",  pass:"puskes123",  role:"Perawat" },
            { user:"admin",    pass:"admin456",   role:"Admin/Dokter" },
            { user:"vt",       pass:"videotron",  role:"Videotron" },
          ].map(a => (
            <div key={a.user} style={{ marginBottom:8,display:"flex",gap:8,alignItems:"center" }}>
              <span style={{ fontSize:".68rem",padding:"2px 8px",background:"var(--orange)",color:"var(--brown)",borderRadius:99,fontWeight:700 }}>{a.role}</span>
              <span style={{ fontSize:".72rem",color:"var(--peach)" }}>{a.user} / {a.pass}</span>
            </div>
          ))}
        </div>)}
      </div>

      {/* Form side */}
      <div style={{ background:"var(--cream)",display:"flex",alignItems:"center",justifyContent:"center",padding:40 }}>
        <div style={{ width:"100%",maxWidth:400 }}>
          {!resetMode ? (
            <>
              <button onClick={onBack}
                style={{ display:"inline-flex",alignItems:"center",gap:6,fontSize:".85rem",color:"var(--brown-55)",background:"none",border:"none",cursor:"pointer",marginBottom:24,padding:0,fontFamily:"var(--font-body)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
                Kembali ke portal publik
              </button>
              <h1 style={{ fontSize:"clamp(1.4rem,2vw,1.9rem)",marginBottom:6 }}>Login Staf</h1>
              <p style={{ color:"var(--brown-55)",marginBottom:28,fontSize:".9rem" }}>Khusus untuk perawat, dokter &amp; petugas Puskesmas Harapan Baru.</p>

              {error && (
                <div style={{ background:"#fdece3",color:"#7a1f00",border:"1px solid #f3b58f",borderRadius:10,padding:"12px 14px",marginBottom:16,fontSize:".85rem" }}>{error}</div>
              )}

              <form onSubmit={handleSubmit} style={{ display:"flex",flexDirection:"column",gap:16 }}>
                <label style={{ display:"flex",flexDirection:"column",gap:6 }}>
                  <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>Nama Pengguna</span>
                  <input value={user} onChange={e=>setUser(e.target.value)} placeholder="mis. siti atau admin.budi" autoComplete="username"
                    style={{ padding:"13px 16px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".95rem" }} />
                </label>
                <label style={{ display:"flex",flexDirection:"column",gap:6 }}>
                  <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>Kata Sandi</span>
                  <input type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="Kata sandi" autoComplete="current-password"
                    style={{ padding:"13px 16px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".95rem" }} />
                </label>
                <button type="submit" disabled={loading}
                  style={{ background:"var(--orange)",border:"none",color:"var(--brown)",padding:"14px 24px",borderRadius:12,fontWeight:700,fontSize:".95rem",cursor:loading?"not-allowed":"pointer",opacity:loading?.7:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"var(--font-body)",marginTop:4 }}>
                  {loading ? "Memverifikasi…" : "Masuk ke Dasbor"}
                </button>
              </form>

              <p style={{ marginTop:20,fontSize:".75rem",color:"var(--brown-55)",textAlign:"center" }}>
                Kredensial ini hanya untuk demonstrasi. Wajib diganti sistem akun resmi sebelum produksi.
              </p>
              <p style={{ fontSize:".75rem",color:"var(--brown-55)",textAlign:"center",marginTop:10 }}>
                <button onClick={() => setResetMode(true)} style={{ background:"none",border:"none",color:"var(--orange)",cursor:"pointer",textDecoration:"underline",fontSize:".75rem" }}>Lupa kata sandi?</button>
              </p>
            </>
          ) : (
            <>
              <button onClick={() => setResetMode(false)}
                style={{ display:"inline-flex",alignItems:"center",gap:6,fontSize:".85rem",color:"var(--brown-55)",background:"none",border:"none",cursor:"pointer",marginBottom:24,padding:0,fontFamily:"var(--font-body)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
                Kembali
              </button>
              <h1 style={{ fontSize:"clamp(1.4rem,2vw,1.9rem)",marginBottom:6 }}>Reset Kata Sandi</h1>
              <p style={{ color:"var(--brown-55)",marginBottom:28,fontSize:".9rem" }}>Masukkan nama pengguna untuk meminta reset kata sandi. Admin akan memproses permintaan Anda.</p>

              {resetMsg && (
                <div style={{ background:"#e8f5e9",color:"#1b5e20",border:"1px solid #81c784",borderRadius:10,padding:"12px 14px",marginBottom:16,fontSize:".85rem" }}>{resetMsg}</div>
              )}
              {error && (
                <div style={{ background:"#fdece3",color:"#7a1f00",border:"1px solid #f3b58f",borderRadius:10,padding:"12px 14px",marginBottom:16,fontSize:".85rem" }}>{error}</div>
              )}

              <form onSubmit={handleReset} style={{ display:"flex",flexDirection:"column",gap:16 }}>
                <label style={{ display:"flex",flexDirection:"column",gap:6 }}>
                  <span style={{ fontSize:".75rem",fontWeight:700,letterSpacing:".02em" }}>Nama Pengguna</span>
                  <input value={resetUser} onChange={e=>setResetUser(e.target.value)} placeholder="mis. siti atau admin.budi" autoComplete="username"
                    style={{ padding:"13px 16px",borderRadius:12,border:"1.5px solid var(--brown-30)",background:"var(--cream)",color:"var(--brown)",fontSize:".95rem" }} />
                </label>
                <button type="submit" disabled={resetLoading}
                  style={{ background:"var(--orange)",border:"none",color:"var(--brown)",padding:"14px 24px",borderRadius:12,fontWeight:700,fontSize:".95rem",cursor:resetLoading?"not-allowed":"pointer",opacity:resetLoading?.7:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"var(--font-body)",marginTop:4 }}>
                  {resetLoading ? "Mengirim…" : "Minta Reset Kata Sandi"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
