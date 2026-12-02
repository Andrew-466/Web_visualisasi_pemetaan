const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

export function formatDate(s: string): string {
  if (!s) return "";
  const [y, m, d] = s.split("-").map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
}

export function capitalize(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function padStart(n: number | string, len: number): string {
  return String(n).padStart(len, "0");
}

export function formatTime(d: Date): string {
  return `${padStart(d.getHours(),2)}:${padStart(d.getMinutes(),2)}:${padStart(d.getSeconds(),2)}`;
}

/** "siti@pkm-harapanbaru.id" -> "siti" (nama petugas dari email). */
export function namaPetugas(email?: string | null): string {
  return email ? email.split("@")[0] : "-";
}

/** Waktu ISO dari database -> "10 Nov 2026, 14.05" (zona waktu perangkat). */
export function formatWaktu(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}, ${padStart(d.getHours(),2)}.${padStart(d.getMinutes(),2)}`;
}
