import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Case, SiteContent, UserSession } from "../../types";
import { BACKEND_ON, listUsers, createUser, deleteUser, resetPassword, type AdminUser } from "../../lib/api";
import { DEFAULT_CONTENT } from "../../data/siteContent";
import { DISEASE_CONFIG, STATUS_CONFIG, EMAIL_DOMAIN } from "../../constants/config";
import { formatDate, formatWaktu, namaPetugas } from "../../utils/format";

const DOMAIN = EMAIL_DOMAIN;
const roleOf = (e: string) => (/^admin[.@]/i.test(e) ? "Admin" : /^vt[.@]/i.test(e) ? "Videotron" : "Perawat");

type Tab = "beranda" | "layanan" | "edukasi" | "jadwal" | "videotron" | "akun" | "kasus";
const TABS: { id: Tab; label: string; hint: string; group: "Halaman depan" | "Sistem" }[] = [
  { id: "beranda",   label: "Beranda & Peta",  hint: "Judul utama, deskripsi, teks peta", group: "Halaman depan" },
  { id: "layanan",   label: "Layanan",         hint: "Daftar layanan kesehatan",          group: "Halaman depan" },
  { id: "edukasi",   label: "Edukasi",         hint: "Artikel & bacaan warga",            group: "Halaman depan" },
  { id: "jadwal",    label: "Jadwal & Kontak", hint: "Jam layanan, alamat, footer",       group: "Halaman depan" },
  { id: "videotron", label: "Teks Videotron",  hint: "Teks berjalan di layar",            group: "Sistem" },
  { id: "akun",      label: "Akun Petugas",    hint: "Perawat, videotron, admin",         group: "Sistem" },
  { id: "kasus",     label: "Data Kasus",      hint: "Tinjau & hapus data keliru",        group: "Sistem" },
];
const CONTENT_TABS: Tab[] = ["beranda", "layanan", "edukasi", "jadwal"];

interface Props {
  session: UserSession;
  cases: Case[];
  content: SiteContent;
  onSaveContent: (c: SiteContent) => Promise<void>;
  marquee: string;
  onSaveMarquee: (t: string) => Promise<void>;
  onEditCase: (c: Case) => void;
  onDeleteCase: (id: number) => void;
  showToast: (m: string, t?: "ok" | "error") => void;
  onViewSite: () => void;
  onLogout: () => void;
}

/** Perkecil gambar (maks. 800px, JPEG) agar ringan disimpan bersama teks halaman depan. */
async function fileToDataUrl(file: File, max = 800, quality = 0.8): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", quality);
}

function ImagePicker({ value, onChange, onError }: { value: string; onChange: (v: string) => void; onError: (m: string) => void }) {
  const pick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { onError("File harus berupa gambar (JPG/PNG/WebP)."); return; }
    try { onChange(await fileToDataUrl(f)); } catch { onError("Gambar tidak bisa dibaca. Coba file lain."); }
  };
  return (
    <div className="adm-field">
      <span className="adm-label">Gambar sampul (opsional)</span>
      <div className="adm-img-row">
        <div className="adm-img-box">{value ? <img src={value} alt="" /> : <span>Belum ada gambar</span>}</div>
        <div className="adm-img-actions">
          <label className="adm-btn adm-btn-ghost adm-btn-small" style={{ textAlign: "center" }}>
            {value ? "Ganti gambar" : "Unggah gambar"}
            <input type="file" accept="image/*" hidden onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {value && <button type="button" className="adm-btn adm-btn-small adm-btn-ghost adm-danger" onClick={() => onChange("")}>Hapus gambar</button>}
          <span className="adm-hint">Otomatis diperkecil. Tanpa gambar, kartu memakai warna polos.</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- potongan UI kecil ---------- */
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="adm-field">
      <span className="adm-label">{label}</span>
      {children}
      {hint && <span className="adm-hint">{hint}</span>}
    </label>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="adm-card">
      <h3 className="adm-card-title">{title}</h3>
      {desc && <p className="adm-card-desc">{desc}</p>}
      {children}
    </section>
  );
}

/** Editor daftar: tambah, hapus, dan geser urutan item. */
function ListEditor<T>({ items, onChange, make, addLabel, noun, render }: {
  items: T[]; onChange: (n: T[]) => void; make: () => T; addLabel: string; noun: string;
  render: (item: T, set: (patch: Partial<T>) => void, i: number) => React.ReactNode;
}) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d; if (j < 0 || j >= items.length) return;
    const n = items.slice(); [n[i], n[j]] = [n[j], n[i]]; onChange(n);
  };
  return (
    <div className="adm-list">
      {items.map((it, i) => (
        <div key={i} className="adm-item">
          <div className="adm-item-head">
            <span className="adm-badge">{noun} {i + 1}</span>
            <span className="adm-item-actions">
              <button type="button" className="adm-icon" title="Naik" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="adm-icon" title="Turun" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="adm-icon adm-danger" title="Hapus"
                onClick={() => { if (confirm(`Hapus ${noun.toLowerCase()} ${i + 1}?`)) onChange(items.filter((_, k) => k !== i)); }}>✕</button>
            </span>
          </div>
          {render(it, p => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x))), i)}
        </div>
      ))}
      {!items.length && <p className="adm-empty">Belum ada {noun.toLowerCase()}. Klik tombol di bawah untuk menambah.</p>}
      <button type="button" className="adm-btn adm-btn-ghost" onClick={() => onChange([...items, make()])}>+ {addLabel}</button>
    </div>
  );
}

export function AdminPanel({ session, cases, content, onSaveContent, marquee, onSaveMarquee, onEditCase, onDeleteCase, showToast, onViewSite, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("beranda");
  const err = (e: unknown) => showToast((e as Error).message, "error");

  /* ----- draf isi halaman depan ----- */
  const [draft, setDraft] = useState<SiteContent>(content);
  const [saving, setSaving] = useState(false);
  const synced = useRef(content);
  // Data dari server datang belakangan: ikuti perubahan selama admin belum mengedit.
  useEffect(() => {
    setDraft(d => (JSON.stringify(d) === JSON.stringify(synced.current) ? content : d));
    synced.current = content;
  }, [content]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(content), [draft, content]);
  const patch = (p: Partial<SiteContent>) => setDraft(d => ({ ...d, ...p }));
  const saveContent = async () => {
    setSaving(true);
    try { await onSaveContent(draft); showToast("Perubahan halaman depan disimpan."); } catch (e) { err(e); } finally { setSaving(false); }
  };

  // Peringatan bila menutup halaman saat ada perubahan yang belum disimpan.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const go = (t: Tab) => setTab(t);

  /* ----- videotron ----- */
  const [vt, setVt] = useState(marquee);
  useEffect(() => { setVt(marquee); }, [marquee]);

  /* ----- akun ----- */
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [nu, setNu] = useState({ name: "", role: "nurse", pass: "" });
  const loadUsers = useCallback(() => {
    if (!BACKEND_ON) return;
    setLoadingUsers(true);
    listUsers().then(u => setUsers(Array.isArray(u) ? u : [])).catch(err).finally(() => setLoadingUsers(false));
  }, []);
  useEffect(() => { if (tab === "akun") loadUsers(); }, [tab, loadUsers]);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = nu.name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!u || (nu.role === "nurse" && (u === "admin" || u === "vt"))) { showToast("Nama pengguna tidak valid (huruf kecil/angka, bukan 'admin' atau 'vt').", "error"); return; }
    if (nu.pass.length < 8) { showToast("Kata sandi minimal 8 karakter.", "error"); return; }
    const email = `${nu.role === "admin" ? "admin." : nu.role === "videotron" ? "vt." : ""}${u}@${DOMAIN}`;
    try { await createUser(email, nu.pass); showToast(`Akun ${email} dibuat.`); setNu({ name: "", role: "nurse", pass: "" }); loadUsers(); } catch (x) { err(x); }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRt) { showToast("Pilih RT terlebih dahulu.", "error"); return; }
    if (!editForm.usia) { showToast("Isi usia pasien.", "error"); return; }
    const cur = cases.find(x => x.id === editId);
    if (!cur) { showToast("Data tidak ditemukan.", "error"); resetEdit(); return; }
    if (cur.diubah_pada && cur.diubah_pada !== editBase && cur.diubah_oleh && cur.diubah_oleh !== session.user) {
      if (!confirm(`Data ini baru diubah oleh lain. Simpan dan timpa?`)) return;
    }
    const pos = [-0.54284, 117.12354];
    const record: Case = {
      id: editId!,
      nama: `Kasus #${editId}`,
      usia: parseInt(editForm.usia, 10),
      rt: editRt.replace(/^..-RT /, ""),
      rw: "-",
      kel: editRt.startsWith("HB") ? "Harapan Baru" : "Rapak Dalam",
      penyakit: editForm.penyakit as Case["penyakit"],
      status: editForm.status as Case["status"],
      tanggal: editForm.tanggal,
      lat: pos[0], lng: pos[1],
    };
    onEditCase(record);
    showToast(`Data ${record.nama} diperbarui.`);
    resetEdit();
  };

  const resetEdit = () => {
    setEditId(null);
    setEditBase(null);
    setEditForm({ usia: "", penyakit: "dbd", status: "aktif", tanggal: new Date().toISOString().slice(0, 10) });
    setEditRt(null);
  };

  const loadCaseForEdit = (c: Case) => {
    setEditId(c.id);
    setEditBase(c.diubah_pada ?? null);
    setEditForm({ usia: String(c.usia), penyakit: c.penyakit, status: c.status, tanggal: c.tanggal });
    setEditRt(`${(c.kel || "").startsWith("Harapan") ? "HB" : "RD"}-RT ${c.rt}`);
  };

  /* ----- data kasus ----- */
  const [q, setQ] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editBase, setEditBase] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ usia: "", penyakit: "dbd", status: "aktif", tanggal: new Date().toISOString().slice(0, 10) });
  const [editRt, setEditRt] = useState<string | null>(null);
  const shownCases = useMemo(() => {
    const k = q.trim().toLowerCase();
    return cases
      .filter(c => !k || `${c.kel} rt ${c.rt} ${DISEASE_CONFIG[c.penyakit]?.name ?? ""}`.toLowerCase().includes(k))
      .sort((a, b) => b.id - a.id).slice(0, 100);
  }, [cases, q]);

  const aktif = cases.filter(c => c.status === "aktif").length;
  const sembuh = cases.filter(c => c.status === "sembuh").length;
  const pantau = cases.filter(c => c.status === "pantau").length;

  const groups = ["Halaman depan", "Sistem"] as const;
  const showSaveBar = CONTENT_TABS.includes(tab);

  return (
    <div className="adm-page">
      <header className="adm-header">
        <div className="adm-header-in">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="adm-avatar">{session.name.charAt(0)}</div>
            <div>
              <strong style={{ display: "block", fontSize: ".92rem" }}>{session.name}</strong>
              <span style={{ fontSize: ".72rem", color: "var(--peach)" }}>Super Admin · Puskesmas Harapan Baru</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="adm-pill adm-pill-orange" onClick={() => { if (!dirty || confirm("Ada perubahan yang belum disimpan. Tetap keluar dari halaman Kelola?")) onViewSite(); }}>Lihat Beranda</button>
            <button className="adm-pill" onClick={() => { if (!dirty || confirm("Ada perubahan yang belum disimpan. Tetap keluar?")) onLogout(); }}>Keluar</button>
          </div>
        </div>
      </header>

      <div className="adm-wrap">
        <div className="adm-stats">
          {[
            { label: "Total Kasus", n: cases.length, cls: "adm-stat-dark" },
            { label: "Aktif", n: aktif, cls: "adm-stat-orange" },
            { label: "Sembuh", n: sembuh, cls: "adm-stat-peach" },
            { label: "Pantau", n: pantau, cls: "adm-stat-cream" },
          ].map(s => (
            <div key={s.label} className={`adm-stat ${s.cls}`}><strong>{s.n}</strong><span>{s.label}</span></div>
          ))}
        </div>

        <div className="adm-layout">
          <nav className="adm-nav" aria-label="Menu kelola">
            {groups.map(g => (
              <div key={g} className="adm-nav-group">
                <span className="adm-nav-title">{g}</span>
                {TABS.filter(t => t.group === g).map(t => (
                  <button key={t.id} className={`adm-nav-item${tab === t.id ? " active" : ""}`} onClick={() => go(t.id)}>
                    <strong>{t.label}</strong><small>{t.hint}</small>
                  </button>
                ))}
              </div>
            ))}
          </nav>

          <main className="adm-main">
            {tab === "beranda" && (
              <>
                <Section title="Bagian utama (Hero)" desc="Teks pertama yang dilihat pengunjung di bagian atas beranda.">
                  <Field label="Label kecil di atas judul"><input className="adm-input" value={draft.hero.badge} onChange={e => patch({ hero: { ...draft.hero, badge: e.target.value } })} /></Field>
                  <div className="adm-grid3">
                    <Field label="Judul — awal"><input className="adm-input" value={draft.hero.titleBefore} onChange={e => patch({ hero: { ...draft.hero, titleBefore: e.target.value } })} /></Field>
                    <Field label="Judul — kata oranye"><input className="adm-input" value={draft.hero.titleHighlight} onChange={e => patch({ hero: { ...draft.hero, titleHighlight: e.target.value } })} /></Field>
                    <Field label="Judul — akhir"><input className="adm-input" value={draft.hero.titleAfter} onChange={e => patch({ hero: { ...draft.hero, titleAfter: e.target.value } })} /></Field>
                  </div>
                  <Field label="Deskripsi"><textarea className="adm-input" rows={3} value={draft.hero.desc} onChange={e => patch({ hero: { ...draft.hero, desc: e.target.value } })} /></Field>
                  <div className="adm-preview">
                    <span>Pratinjau judul</span>
                    <h4>{draft.hero.titleBefore} <em>{draft.hero.titleHighlight}</em> {draft.hero.titleAfter}</h4>
                  </div>
                </Section>
                <Section title="Penjelasan peta sebaran" desc="Paragraf di bawah judul bagian peta interaktif. Isi peta sendiri hanya diubah oleh perawat.">
                  <Field label="Deskripsi peta"><textarea className="adm-input" rows={4} value={draft.mapDesc} onChange={e => patch({ mapDesc: e.target.value })} /></Field>
                </Section>
                <Section title="Penjelasan tiap bagian" desc="Paragraf singkat di bawah judul bagian lain di beranda, supaya pengunjung langsung paham kegunaannya.">
                  <Field label="Statistik & Tren"><textarea className="adm-input" rows={3} value={draft.statsDesc} onChange={e => patch({ statsDesc: e.target.value })} /></Field>
                  <Field label="Layanan kesehatan"><textarea className="adm-input" rows={3} value={draft.servicesDesc} onChange={e => patch({ servicesDesc: e.target.value })} /></Field>
                  <Field label="Bacaan kesehatan warga"><textarea className="adm-input" rows={3} value={draft.eduDesc} onChange={e => patch({ eduDesc: e.target.value })} /></Field>
                  <Field label="Jadwal & Kontak"><textarea className="adm-input" rows={3} value={draft.contactDesc} onChange={e => patch({ contactDesc: e.target.value })} /></Field>
                </Section>
              </>
            )}

            {tab === "layanan" && (
              <Section title="Layanan kesehatan" desc="Kartu layanan di beranda. Kartu pertama tampil gelap, dan setiap kartu ke-1, 4, 7, … tampil lebih lebar.">
                <ListEditor items={draft.services} onChange={services => patch({ services })} noun="Layanan" addLabel="Tambah layanan" make={() => ({ title: "", desc: "" })}
                  render={(s, set) => (
                    <>
                      <Field label="Nama layanan"><input className="adm-input" value={s.title} onChange={e => set({ title: e.target.value })} /></Field>
                      <Field label="Keterangan singkat"><textarea className="adm-input" rows={2} value={s.desc} onChange={e => set({ desc: e.target.value })} /></Field>
                    </>
                  )} />
              </Section>
            )}

            {tab === "edukasi" && (
              <Section title="Bacaan kesehatan warga" desc="Artikel di bagian Edukasi. Tiap artikel boleh punya gambar, isi lengkap, atau tautan luar — semuanya opsional.">
                <ListEditor items={draft.articles} onChange={articles => patch({ articles })} noun="Artikel" addLabel="Tambah artikel" make={() => ({ tag: "", title: "", desc: "", url: "", image: "", body: "" })}
                  render={(a, set) => (
                    <>
                      <ImagePicker value={a.image} onChange={image => set({ image })} onError={m => showToast(m, "error")} />
                      <Field label="Label (mis. Prioritas)"><input className="adm-input" value={a.tag} onChange={e => set({ tag: e.target.value })} /></Field>
                      <Field label="Judul"><input className="adm-input" value={a.title} onChange={e => set({ title: e.target.value })} /></Field>
                      <Field label="Ringkasan singkat" hint="Tampil di kartu."><textarea className="adm-input" rows={2} value={a.desc} onChange={e => set({ desc: e.target.value })} /></Field>
                      <Field label="Isi artikel lengkap (opsional)" hint="Jika diisi, tombol “Baca →” membuka artikel ini langsung di situs. Pisahkan paragraf dengan baris kosong."><textarea className="adm-input" rows={6} value={a.body} onChange={e => set({ body: e.target.value })} /></Field>
                      <Field label="Tautan luar (opsional)" hint={a.url ? "Tombol “Baca →” akan membuka tautan ini (menggantikan isi artikel)." : "Isi bila artikel ada di situs lain. Awali dengan https://"}><input className="adm-input" inputMode="url" placeholder="https://" value={a.url} onChange={e => set({ url: e.target.value })} /></Field>
                      <p className="adm-note">{a.url ? "Tombol Baca → membuka tautan luar." : a.body.trim() ? "Tombol Baca → membuka isi artikel di situs." : "Tanpa tautan dan isi artikel, kartu hanya menampilkan judul & ringkasan (tanpa tombol Baca)."}</p>
                    </>
                  )} />
              </Section>
            )}

            {tab === "jadwal" && (
              <>
                <Section title="Jam pelayanan" desc="Tampil di bagian Jadwal & Kontak.">
                  <ListEditor items={draft.hours} onChange={hours => patch({ hours })} noun="Baris" addLabel="Tambah baris jadwal" make={() => ({ day: "", time: "" })}
                    render={(h, set) => (
                      <div className="adm-grid2">
                        <Field label="Hari"><input className="adm-input" value={h.day} onChange={e => set({ day: e.target.value })} /></Field>
                        <Field label="Jam"><input className="adm-input" value={h.time} onChange={e => set({ time: e.target.value })} /></Field>
                      </div>
                    )} />
                </Section>
                <Section title="Kontak Puskesmas" desc="Dipakai di bagian Kontak dan di footer.">
                  <Field label="Alamat"><textarea className="adm-input" rows={2} value={draft.contact.alamat} onChange={e => patch({ contact: { ...draft.contact, alamat: e.target.value } })} /></Field>
                  <div className="adm-grid2">
                    <Field label="Telepon"><input className="adm-input" value={draft.contact.telepon} onChange={e => patch({ contact: { ...draft.contact, telepon: e.target.value } })} /></Field>
                    <Field label="Surel"><input className="adm-input" type="email" value={draft.contact.surel} onChange={e => patch({ contact: { ...draft.contact, surel: e.target.value } })} /></Field>
                  </div>
                </Section>
                <Section title="Footer">
                  <Field label="Kalimat tentang portal"><textarea className="adm-input" rows={3} value={draft.footerAbout} onChange={e => patch({ footerAbout: e.target.value })} /></Field>
                </Section>
              </>
            )}

            {showSaveBar && (
              <div className={`adm-savebar${dirty ? " dirty" : ""}`}>
                <span>{dirty ? "Ada perubahan yang belum disimpan" : "Semua perubahan sudah tersimpan"}</span>
                <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="adm-btn adm-btn-ghost" disabled={saving} onClick={() => { if (confirm("Kembalikan seluruh teks halaman depan ke isi bawaan? (Belum tersimpan sampai Anda menekan Simpan.)")) setDraft(DEFAULT_CONTENT); }}>Isi bawaan</button>
                  <button className="adm-btn adm-btn-ghost" disabled={!dirty || saving} onClick={() => setDraft(content)}>Batalkan</button>
                  <button className="adm-btn" disabled={!dirty || saving} onClick={saveContent}>{saving ? "Menyimpan…" : "Simpan perubahan"}</button>
                </span>
              </div>
            )}

            {tab === "videotron" && (
              <Section title="Teks berjalan videotron" desc="Berubah di semua layar videotron dalam waktu sekitar 30 detik setelah disimpan.">
                <Field label="Teks"><textarea className="adm-input" rows={4} value={vt} onChange={e => setVt(e.target.value)} /></Field>
                <div className="adm-actions">
                  <button className="adm-btn" disabled={vt === marquee} onClick={() => onSaveMarquee(vt).then(() => showToast("Teks videotron disimpan.")).catch(err)}>Simpan teks</button>
                </div>
              </Section>
            )}

            {tab === "akun" && (
              <>
                <Section title="Akun petugas" desc="Perawat menginput data kasus, operator videotron hanya melihat layar videotron, admin mengelola isi situs.">
                  {!BACKEND_ON ? (
                    <p className="adm-empty">Aktif setelah aplikasi tersambung ke Supabase dan Edge Function <code>kelola-akun</code> dipasang.</p>
                  ) : (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead><tr><th>Email</th><th>Peran</th><th style={{ textAlign: "right" }}>Aksi</th></tr></thead>
                        <tbody>
                          {users.map(u => (
                            <tr key={u.id}>
                              <td>{u.email}</td>
                              <td><span className={`adm-role adm-role-${roleOf(u.email).toLowerCase()}`}>{roleOf(u.email)}</span></td>
                              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                <button className="adm-btn adm-btn-small adm-btn-ghost" onClick={() => { const p = prompt(`Kata sandi baru untuk ${u.email} (min. 8 karakter):`); if (p) resetPassword(u.id, p).then(() => showToast("Kata sandi diganti.")).catch(err); }}>Ganti sandi</button>{" "}
                                {u.email !== session.user && <button className="adm-btn adm-btn-small adm-btn-ghost adm-danger" onClick={() => { if (confirm(`Hapus akun ${u.email}?`)) deleteUser(u.id).then(() => { showToast("Akun dihapus."); loadUsers(); }).catch(err); }}>Hapus</button>}
                              </td>
                            </tr>
                          ))}
                          {!users.length && <tr><td colSpan={3} className="adm-empty">{loadingUsers ? "Memuat…" : "Belum ada data akun."}</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Section>
                {BACKEND_ON && (
                  <Section title="Tambah akun" desc={`Saat login cukup ketik nama: “nama” (perawat), “vt.nama” (videotron), “admin.nama” (admin). Email lengkap: nama@${DOMAIN}.`}>
                    <form onSubmit={addUser}>
                      <div className="adm-grid3">
                        <Field label="Nama pengguna"><input className="adm-input" placeholder="mis. siti" value={nu.name} onChange={e => setNu(v => ({ ...v, name: e.target.value }))} /></Field>
                        <Field label="Peran">
                          <select className="adm-input" value={nu.role} onChange={e => setNu(v => ({ ...v, role: e.target.value }))}>
                            <option value="nurse">Perawat</option><option value="videotron">Videotron</option><option value="admin">Admin</option>
                          </select>
                        </Field>
                        <Field label="Kata sandi"><input className="adm-input" type="password" placeholder="min. 8 karakter" value={nu.pass} onChange={e => setNu(v => ({ ...v, pass: e.target.value }))} /></Field>
                      </div>
                      <div className="adm-actions"><button className="adm-btn" type="submit">Tambah akun</button></div>
                    </form>
                  </Section>
                )}
              </>
            )}

            {tab === "kasus" && (
              <Section title="Data kasus" desc="Admin tidak mengubah peta. Di sini data hanya ditinjau dan, bila keliru, dihapus. Input dan ubah data dilakukan perawat; kolom “Diinput oleh” dan “Terakhir diubah” dicatat otomatis (data lama tampil “-”). Menampilkan 100 data terbaru.">
                <Field label="Cari"><input className="adm-input" placeholder="Cari kelurahan, RT, atau penyakit…" value={q} onChange={e => setQ(e.target.value)} /></Field>
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead><tr><th>Tanggal</th><th>Lokasi</th><th>Penyakit</th><th>Usia</th><th>Status</th><th>Diinput oleh</th><th>Terakhir diubah</th><th style={{ textAlign: "right" }}>Aksi</th></tr></thead>
                    <tbody>
                      {shownCases.map(c => (
                        <tr key={c.id}>
                          <td>{formatDate(c.tanggal)}</td>
                          <td>{c.kel} · RT {c.rt}</td>
                          <td>{DISEASE_CONFIG[c.penyakit]?.name ?? c.penyakit}</td>
                          <td>{c.usia}</td>
                          <td><span className={`status-${c.status}`}>{STATUS_CONFIG[c.status]?.label ?? c.status}</span></td>
                          <td title={c.dibuat_oleh ?? ""}>{namaPetugas(c.dibuat_oleh)}</td>
                          <td title={c.diubah_oleh ?? ""}>{c.diubah_oleh ? <>{namaPetugas(c.diubah_oleh)}<br /><small style={{ color: "var(--brown-55)" }}>{formatWaktu(c.diubah_pada)}</small></> : "-"}</td>
                            <td style={{ textAlign: "right" }}>
                                <button className="adm-btn adm-btn-small adm-btn-ghost adm-danger" onClick={() => { if (confirm(`Hapus data ${c.nama}?`)) { onDeleteCase(c.id); showToast("Data dihapus."); } }}>Hapus</button>
                                {editId === null && <button className="adm-btn adm-btn-small adm-btn-ghost" onClick={() => loadCaseForEdit(c)}>Edit</button>}
                              </td>
                        </tr>
                      ))}
                      {!shownCases.length && <tr><td colSpan={8} className="adm-empty">Tidak ada data.</td></tr>}
                    </tbody>
                  </table>
                </div>

                {editId !== null && (
                  <Section title="Edit Data Kasus" desc="Ubah data kasus yang dipilih. Simpan untuk memperbarui di server.">
                    <form onSubmit={handleEditSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <label className="adm-field">
                          <span className="adm-label">Usia</span>
                          <input type="number" min={0} max={120} value={editForm.usia} onChange={e => setEditForm(f => ({ ...f, usia: e.target.value }))} className="adm-input" required />
                        </label>
                        <label className="adm-field">
                          <span className="adm-label">Tanggal</span>
                          <input type="date" value={editForm.tanggal} onChange={e => setEditForm(f => ({ ...f, tanggal: e.target.value }))} className="adm-input" required />
                        </label>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <label className="adm-field">
                          <span className="adm-label">Penyakit</span>
                          <select value={editForm.penyakit} onChange={e => setEditForm(f => ({ ...f, penyakit: e.target.value }))} className="adm-input">
                            {Object.entries(DISEASE_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
                          </select>
                        </label>
                        <label className="adm-field">
                          <span className="adm-label">Status</span>
                          <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} className="adm-input">
                            {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                          </select>
                        </label>
                      </div>
                      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                        <button type="submit" className="adm-btn">Simpan Perubahan</button>
                        <button type="button" className="adm-btn adm-btn-ghost" onClick={resetEdit}>Batal</button>
                      </div>
                    </form>
                  </Section>
                )}

              </Section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
