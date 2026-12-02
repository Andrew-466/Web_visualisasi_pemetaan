import type { DiseaseConfig, StatusConfig } from "../types";

export const AUTH_KEY = "puskesmas_auth_session_v1";
export const DATA_KEY = "puskesmas_cases_data_v2";
/** Domain email akun petugas; di layar login cukup mengetik nama (mis. "siti" atau "admin.budi"). */
export const EMAIL_DOMAIN = "pkm-harapanbaru.id";
export const SETTINGS_KEY = "puskesmas_vt_settings_v1";

export const STAFF_CREDS: Record<string, { pass: string; name: string; role: "nurse" | "videotron" | "admin" }> = {
  "perawat": { pass: "puskes123",  name: "Perawat Harapan Baru",    role: "nurse" },
  "admin":   { pass: "admin456",   name: "Admin Puskesmas",        role: "admin" },
  "vt":      { pass: "videotron",  name: "Operator Videotron",     role: "videotron" },
};

export const VT_DEFAULTS = {
  marquee: "Puskesmas Harapan Baru & Rapak Dalam · Pelayanan prima untuk keluarga sehat · Dapatkan konsultasi gratis setiap Senin–Jumat 08.00–14.00 Wita ·",
};

export const DISEASE_CONFIG: Record<string, DiseaseConfig> = {
  dbd:        { name: "DBD",          short: "DBD", color: "#FF9644" },
  diarep:     { name: "Diare",        short: "DIA", color: "#B8530A" },
  tbc:        { name: "TBC",          short: "TBC", color: "#FFAE60" },
  hipertensi: { name: "Hipertensi",   short: "HIP", color: "#7A3800" },
  ispa:       { name: "ISPA",         short: "ISP", color: "#562F00" },
};

export const STATUS_CONFIG: Record<string, StatusConfig> = {
  aktif:  { label: "Aktif",  class: "aktif" },
  sembuh: { label: "Sembuh", class: "sembuh" },
  pantau: { label: "Pantau", class: "pantau" },
};

export const LIST_RW = ["Harapan Baru", "Rapak Dalam"];

export const KELURAHAN_LIST = ["Harapan Baru", "Rapak Dalam"] as const;
export type KelurahanName = typeof KELURAHAN_LIST[number];

export const MAP_CENTER: [number, number] = [-0.54284, 117.12354];
export const DEFAULT_ZOOM = 14.2;
export const MIN_ZOOM = 13;
export const MAX_ZOOM = 18;

export const KELURAHAN_BOUNDS: [[number, number], [number, number]] = [
  [-0.5749, 117.0976],
  [-0.5107, 117.1495],
];
