export type DiseaseKey = "dbd" | "diarep" | "tbc" | "hipertensi" | "ispa";
export type StatusKey = "aktif" | "sembuh" | "pantau";
export type UserRole = "public" | "nurse" | "videotron";
export type AppView = "public" | "login" | "nurse" | "admin" | "videotron";

export interface Case {
  id: number;
  nama: string;
  usia: number;
  rt: string;
  rw: string;
  kel?: string;
  penyakit: DiseaseKey;
  status: StatusKey;
  tanggal: string;
  lat: number;
  lng: number;
  /** Dicatat otomatis oleh database (email petugas); kosong pada data lama / mode demo. */
  dibuat_oleh?: string | null;
  diubah_oleh?: string | null;
  diubah_pada?: string | null;
}

export interface Landmark {
  id: string;
  nama: string;
  kategori: "puskes" | "sekolah" | "masjid" | "pasar";
  desc: string;
  lat: number;
  lng: number;
}

export interface UserSession {
  user: string;
  name: string;
  role: string;
  time: number;
}

export interface DiseaseConfig {
  name: string;
  short: string;
  color: string;
}

export interface StatusConfig {
  label: string;
  class: string;
}

export interface RwAgg {
  dbd: number;
  diarep: number;
  tbc: number;
  hipertensi: number;
  ispa: number;
  total: number;
}

/** Teks halaman depan yang bisa diubah admin. */
export interface SiteContent {
  hero: { badge: string; titleBefore: string; titleHighlight: string; titleAfter: string; desc: string };
  mapDesc: string;
  statsDesc: string;
  servicesDesc: string;
  eduDesc: string;
  contactDesc: string;
  services: { title: string; desc: string }[];
  articles: { tag: string; title: string; desc: string; url: string; image: string; body: string }[];
  hours: { day: string; time: string }[];
  contact: { alamat: string; telepon: string; surel: string };
  footerAbout: string;
}
