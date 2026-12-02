import type { Case } from "../types";

/** Penyakit menular (dipakai bila ingin membatasi tampilan ke penyakit menular saja). */
export const MENULAR = [["dbd", "DBD"], ["diarep", "Diare"], ["tbc", "TBC"], ["ispa", "ISPA"]] as const;

export interface CaseFilter {
  /** Kode penyakit yang ditampilkan (kosong = tidak ada yang tampil). */
  diseases: Set<string>;
  /** "all" atau salah satu: aktif | sembuh | pantau. */
  status: string;
  /** Periode dalam hari terakhir; 0 = semua waktu. */
  days: number;
}

const rtKey = (c: Case) => `${(c.kel || "").startsWith("Harapan") ? "HB" : "RD"}-RT ${c.rt}`;

function pass(c: Case, f: CaseFilter, since: number) {
  if (!f.diseases.has(c.penyakit)) return false;
  if (f.status !== "all" && c.status !== f.status) return false;
  if (since && new Date(c.tanggal).getTime() < since) return false;
  return true;
}

/** Jumlah kasus per RT (key "HB-RT 24") sesuai filter penyakit, status, dan periode. */
export function aggregateCases(cases: Case[], f: CaseFilter): Record<string, number> {
  const since = f.days > 0 ? Date.now() - f.days * 864e5 : 0;
  const out: Record<string, number> = {};
  cases.forEach((c) => { if (pass(c, f, since)) out[rtKey(c)] = (out[rtKey(c)] || 0) + 1; });
  return out;
}

/** Rincian per RT per penyakit (key RT -> { ispa: 1, dbd: 1 }), dengan filter yang sama. */
export function aggregateByDisease(cases: Case[], f: CaseFilter): Record<string, Record<string, number>> {
  const since = f.days > 0 ? Date.now() - f.days * 864e5 : 0;
  const out: Record<string, Record<string, number>> = {};
  cases.forEach((c) => { if (pass(c, f, since)) { const k = rtKey(c); (out[k] ||= {})[c.penyakit] = (out[k][c.penyakit] || 0) + 1; } });
  return out;
}
