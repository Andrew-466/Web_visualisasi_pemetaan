import type { SiteContent, UserSession } from "../types";
import type { AppView } from "../types";

export const CONTENT_KEY = "puskesmas_site_content_v1";

/** Isi bawaan halaman depan; dipakai selama admin belum mengubahnya. */
export const DEFAULT_CONTENT: SiteContent = {
  hero: {
    badge: "Kelurahan Harapan Baru & Rapak Dalam · Loa Janan Ilir · Samarinda",
    titleBefore: "Informasi kesehatan warga",
    titleHighlight: "Harapan Baru",
    titleAfter: "dalam satu peta",
    desc: "Portal Puskesmas Harapan Baru & Rapak Dalam menghadirkan layanan, edukasi, dan sebaran kasus kesehatan di dua kelurahan wilayah Kecamatan Loa Janan Ilir secara terbuka.",
  },
  mapDesc: "Peta difokuskan pada batas dua kelurahan (Harapan Baru & Rapak Dalam) di wilayah Kecamatan Loa Janan Ilir, Kota Samarinda, Kalimantan Timur. Setiap poligon pada peta mewakili batas RT level terkecil.",
  statsDesc: "Ringkasan jumlah kasus penyakit di wilayah kerja Puskesmas berdasarkan data yang dicatat petugas, agar warga dapat melihat perkembangan dan lebih waspada.",
  servicesDesc: "Daftar layanan yang dapat Anda peroleh di Puskesmas Harapan Baru. Datang langsung pada jam pelayanan, atau hubungi kami untuk menanyakan layanan yang Anda butuhkan.",
  eduDesc: "Informasi dan tips kesehatan dari petugas Puskesmas agar warga dapat mencegah penyakit dan menjaga kesehatan keluarga.",
  contactDesc: "Lihat jam buka dan lokasi Puskesmas, atau kirim pesan bila ada pertanyaan dan saran. Untuk kondisi gawat darurat, segera menuju rumah sakit terdekat.",
  services: [
    { title: "Pemeriksaan Umum", desc: "Konsultasi dokter/perawat untuk keluhan harian dan penanganan awal kondisi darurat ringan." },
    { title: "KIA & KB", desc: "Kesehatan ibu, anak & keluarga berencana." },
    { title: "Imunisasi", desc: "Imunisasi dasar lengkap untuk balita." },
    { title: "Gizi Masyarakat", desc: "Pemantauan tumbuh kembang, edukasi gizi seimbang, dan pencegahan stunting." },
    { title: "Laboratorium", desc: "Pemeriksaan penunjang dasar: darah, urine, gula." },
    { title: "Promkes & Edukasi", desc: "Penyuluhan dan penggerakan masyarakat sehat." },
  ],
  articles: [
    { tag: "Prioritas", title: "3M Plus: Kunci Cegah DBD di Musim Hujan", desc: "Menguras, menutup, mendaur ulang, dan memelihara ikan pemakan jentik mencegah nyamuk Aedes aegypti berkembang biak.", url: "", image: "", body: "DBD (Demam Berdarah Dengue) ditularkan oleh nyamuk Aedes aegypti yang berkembang biak di tempat air tertutup. 3M Plus terdiri atas: Menguras bak mandi, tempat tongkat, dan wadah air sekali seminggu; Menutup wadah penyimpanan air erat-erat; Mendaur ulang barang bekas yang dapat menampung air hujan; Plus: memelihara ikan pemakan jentik (ikan gabus, tilapia) di wadah air, serta menggunakan abulas atau lotion anti nyamuk." },
    { tag: "Hidup Sehat", title: "Diet Lokal Samarinda: Ikan & Sayur Turunkan Hipertensi", desc: "Konsumsi ikan laut dan sayuran lokal membantu menurunkan tekanan darah tinggi.", url: "", image: "", body: "Hipertensi atau tekanan darah tinggi dapat dikontrol dengan pola makan sehat. Di Samarinda, ikan laut (kakap, tongkol, tenggiri) kaya asam lemak omega-3 yang baik untuk jantung. Sayuran seperti bayam, kangkung, dan terong hijau mengandung kalium yang membantu menurunkan tekanan darah. Kurangi garam, gorengan, dan makanan berkohol." },
    { tag: "Ibu & Anak", title: "Jadwal Posyandu RW 001–007 Bulan Ini", desc: "Posyandu melayani pemantauan tumbuh kembang balita, imunisasi, dan konsultasi KIA.", url: "", image: "", body: "Posyandu (Pos Pelayanan Terpadu) di setiap RW di Kelurahan Harapan Baru dan Rapak Dalam buka setiap minggu. Layanan yang tersedia: pemantauan berat badan balita, imunisasi dasar, vitamin A, tabelisasi zat besi untuk ibu hamil, dan konsultasi ASI eksklusif. Datanglah dengan KMS (Kartu Menuju Sehat) balita dan buku KIA ibu hamil." },
    { tag: "ISPA", title: "Cuaca Ekstrem? Cegah ISPA Sejak Dini", desc: "ISPA (Infeksi Saluran Pernapasan Akut) cenderung naik saat pergantian musim dan udara kering.", url: "", image: "", body: "ISPA disebabkan oleh virus yang menular melalui tetesan napas. Pencegahan: cuci tangan pakai sabun, gunakan masker saat batuk/pilek, konsumsi makanan bergizi, cukup air putih, dan hindari asap rokok. Jika demam lebih dari 3 hari atau sesak napas, segera periksa ke Puskesmas terdekat." },
  ],
  hours: [
    { day: "Senin–Kamis", time: "07.30 – 14.30 WITA" },
    { day: "Jumat", time: "07.30 – 11.30 WITA" },
    { day: "Sabtu", time: "07.30 – 13.00 WITA" },
    { day: "Minggu", time: "Tutup (darurat: RS terdekat)" },
  ],
  contact: {
    alamat: "Jalan Kurnia Makmur No. 83, Harapan Baru, Samarinda 75131",
    telepon: "(0541) 260039",
    surel: "upt.pkmharapanbaru@gmail.com",
  },
  footerAbout: "Portal informasi kesehatan & peta sebaran kasus untuk mendukung kerja Puskesmas Harapan Baru bersama petugas Promkes.",
};

const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
const list = <T,>(v: unknown, d: T[], pick: (x: Record<string, unknown>) => T): T[] =>
  Array.isArray(v) ? v.filter(x => x && typeof x === "object").map(x => pick(x as Record<string, unknown>)) : d;

/** Gabungkan data tersimpan dengan isi bawaan agar field yang hilang tetap aman. */
export function mergeContent(raw: unknown): SiteContent {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const D = DEFAULT_CONTENT;
  return {
    hero: {
      badge: str(r.hero?.badge, D.hero.badge), titleBefore: str(r.hero?.titleBefore, D.hero.titleBefore),
      titleHighlight: str(r.hero?.titleHighlight, D.hero.titleHighlight), titleAfter: str(r.hero?.titleAfter, D.hero.titleAfter),
      desc: str(r.hero?.desc, D.hero.desc),
    },
    mapDesc: str(r.mapDesc, D.mapDesc),
    statsDesc: str(r.statsDesc, D.statsDesc),
    servicesDesc: str(r.servicesDesc, D.servicesDesc),
    eduDesc: str(r.eduDesc, D.eduDesc),
    contactDesc: str(r.contactDesc, D.contactDesc),
    services: list(r.services, D.services, x => ({ title: str(x.title, ""), desc: str(x.desc, "") })),
    articles: list(r.articles, D.articles, x => ({ tag: str(x.tag, ""), title: str(x.title, ""), desc: str(x.desc, ""), url: str(x.url, ""), image: str(x.image, ""), body: str(x.body, "") })),
    hours: list(r.hours, D.hours, x => ({ day: str(x.day, ""), time: str(x.time, "") })),
    contact: { alamat: str(r.contact?.alamat, D.contact.alamat), telepon: str(r.contact?.telepon, D.contact.telepon), surel: str(r.contact?.surel, D.contact.surel) },
    footerAbout: str(r.footerAbout, D.footerAbout),
  };
}

export function parseContent(json: string | null | undefined): SiteContent {
  try { return mergeContent(json ? JSON.parse(json) : null); } catch { return mergeContent(null); }
}

export const loadLocalContent = (): SiteContent => {
  try { return parseContent(localStorage.getItem(CONTENT_KEY)); } catch { return mergeContent(null); }
};
export const saveLocalContent = (c: SiteContent) => { try { localStorage.setItem(CONTENT_KEY, JSON.stringify(c)); } catch {} };

/** Halaman utama tiap peran setelah login. */
export const homeView = (s: Pick<UserSession, "role"> | null): AppView =>
  !s ? "public" : s.role === "admin" ? "admin" : s.role === "videotron" ? "videotron" : "nurse";
