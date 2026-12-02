import type { Case } from "../types";
import { DISEASE_CONFIG, STATUS_CONFIG } from "../constants/config";
import { downloadXlsx } from "./xlsx";

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const rtKeyOf = (c: Case) => `${(c.kel || "").startsWith("Harapan") ? "HB" : "RD"}-RT ${c.rt}`;

/** Ekspor data satu bulan (format "YYYY-MM"): ringkasan per RT, per hari, dan daftar kasus. */
export function exportMonthExcel(cases: Case[], month: string) {
  const list = cases.filter((c) => c.tanggal.startsWith(month)).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const dk = Object.keys(DISEASE_CONFIG) as (keyof typeof DISEASE_CONFIG)[];
  const dn = dk.map((k) => DISEASE_CONFIG[k].name);
  const sum = (rows: number[][]) => dn.map((_, i) => rows.reduce((a, r) => a + r[i], 0));

  const byRt = new Map<string, { kel: string; rt: string; n: number[] }>();
  list.forEach((c) => {
    const k = `${c.kel}|${c.rt}`; if (!byRt.has(k)) byRt.set(k, { kel: c.kel || "-", rt: c.rt, n: dn.map(() => 0) });
    byRt.get(k)!.n[dk.indexOf(c.penyakit)]++;
  });
  const rtRows = [...byRt.values()].sort((a, b) => a.kel.localeCompare(b.kel) || a.rt.localeCompare(b.rt));
  const sheetRt = [["Kelurahan", "RT", ...dn, "Total"],
    ...rtRows.map((r) => [r.kel, r.rt, ...r.n, r.n.reduce((a, b) => a + b, 0)]),
    ["TOTAL", "", ...sum(rtRows.map((r) => r.n)), list.length]];

  const [y, m] = month.split("-").map(Number); const days = new Date(y, m, 0).getDate();
  const dayRows = Array.from({ length: days }, (_, i) => {
    const t = `${month}-${String(i + 1).padStart(2, "0")}`;
    const n = dk.map((k) => list.filter((c) => c.tanggal === t && c.penyakit === k).length);
    return { t, n };
  });
  const sheetDay = [["Tanggal", ...dn, "Total"],
    ...dayRows.map((r) => [r.t, ...r.n, r.n.reduce((a, b) => a + b, 0)]),
    ["TOTAL", ...sum(dayRows.map((r) => r.n)), list.length]];

  const sheetCase = [["No", "Tanggal", "Kelurahan", "RT", "Usia", "Penyakit", "Status"],
    ...list.map((c, i) => [i + 1, c.tanggal, c.kel || "-", c.rt, c.usia, DISEASE_CONFIG[c.penyakit].name, STATUS_CONFIG[c.status].label])];

  downloadXlsx(`Kasus_Penyakit_${month}.xlsx`, [
    { name: "Ringkasan per RT", rows: sheetRt, widths: [16, 8, ...dn.map(() => 11), 9] },
    { name: "Per Hari", rows: sheetDay, widths: [13, ...dn.map(() => 11), 9] },
    { name: "Data Kasus", rows: sheetCase, widths: [6, 13, 16, 8, 8, 14, 12] },
  ]);
  return { total: list.length, label: `${BULAN[m - 1]} ${y}` };
}
