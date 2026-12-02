import type { DiseaseKey, StatusKey } from "../types";
import { DISEASE_CONFIG } from "../constants/config";

export function diseaseMarkerColor(status: StatusKey): string {
  if (status === "aktif") return "#FF9644";
  if (status === "sembuh") return "#562F00";
  return "#FFCE99";
}

export function diseaseMarkerRadius(status: StatusKey): number {
  return status === "aktif" ? 10 : 7;
}

export function makeDivIconHtml(penyakit: DiseaseKey, status: StatusKey): string {
  const cfg = DISEASE_CONFIG[penyakit];
  const bg = diseaseMarkerColor(status);
  const textColor = status === "pantau" ? "#562F00" : "#FFFDF1";
  return `<div style="
    width:36px;height:44px;display:flex;flex-direction:column;align-items:center;
  ">
    <div style="
      width:36px;height:36px;border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);background:${bg};border:2px solid #562F00;
      display:flex;align-items:center;justify-content:center;
    ">
      <span style="transform:rotate(45deg);font-size:9px;font-weight:700;color:${textColor};font-family:sans-serif;">${cfg.short}</span>
    </div>
    <div style="width:4px;height:8px;background:#562F00;margin-top:-2px;border-radius:0 0 2px 2px;"></div>
  </div>`;
}

export function makeDivIconSvgDataUrl(
  penyakit: DiseaseKey,
  status: StatusKey,
): string {
  const cfg = DISEASE_CONFIG[penyakit];
  const bg = diseaseMarkerColor(status);
  const textColor = status === "pantau" ? "#562F00" : "#FFFDF1";
  const short = cfg.short;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
  <g transform="translate(0, 0)">
    <path d="M 18 34 L 2 18 A 17 17 0 1 1 34 18 Z"
          fill="${bg}" stroke="#562F00" stroke-width="2" stroke-linejoin="round"/>
    <text x="18" y="19" text-anchor="middle" dominant-baseline="middle"
          font-family="sans-serif" font-weight="700" font-size="9" fill="${textColor}">${short}</text>
    <rect x="17" y="34" width="2" height="8" fill="#562F00"/>
  </g>
</svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export function makeLandmarkHtml(kategori: string): string {
  const icons: Record<string, string> = {
    puskes: "🏥",
    sekolah: "🏫",
    masjid: "🕌",
    pasar: "🏪",
  };
  const icon = icons[kategori] || "📍";
  return `<div style="
    width:32px;height:32px;border-radius:50%;
    background:#562F00;border:2px solid #FF9644;
    display:flex;align-items:center;justify-content:center;
    font-size:14px;box-shadow:0 2px 8px rgba(86,47,0,0.4);
  ">${icon}</div>`;
}

export function pickMarkerSvgDataUrl(): string {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="11" fill="#FF9644" stroke="#562F00" stroke-width="3"/>
  <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,150,68,.35)" stroke-width="6"/>
</svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
