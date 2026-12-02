import { useEffect, useMemo, useRef, useState } from "react";
import Map from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import OSM from "ol/source/OSM";
import Feature from "ol/Feature";
import Polygon from "ol/geom/Polygon";
import Point from "ol/geom/Point";
import { Style, Fill, Stroke, Text, Icon } from "ol/style";
import Overlay from "ol/Overlay";
import { fromLonLat } from "ol/proj";
import { getCenter, boundingExtent, type Extent } from "ol/extent";
import type { Case } from "../../types";
import {
  MAP_CENTER,
  DEFAULT_ZOOM,
  MIN_ZOOM,
  MAX_ZOOM,
  KELURAHAN_BOUNDS,
  DISEASE_CONFIG,
  STATUS_CONFIG,
} from "../../constants/config";
import {
  batasKeduaKelurahan,
  batasRT,
  RT_LABEL_POSITION,
  KELURAHAN_COLORS,
  KELURAHAN_BIG_LABEL,
  AREA_HUTAN,
  HUTAN_FILL,
  HUTAN_STROKE,
  HUTAN_LABEL,
  landmarks,
} from "../../data/mapData";
import { makeDivIconSvgDataUrl } from "../../utils/mapHelpers";
import { formatDate } from "../../utils/format";

interface Props {
  cases: Case[];
  counts?: Record<string, number>;
  /** Rincian per RT per penyakit untuk popup. */
  breakdown?: Record<string, Record<string, number>>;
  /** Dipanggil saat tombol filter Penyakit/Status berubah (dan saat pertama tampil). */
  onFilterChange?: (diseases: Set<string>, status: string) => void;
  maxCount?: number;
  height?: string;
}

function rtLabelFromKey(k: string): string {
  const clean = k.replace("HB-", "").replace("RD-", "");
  return clean.replace(/-[AB]$/i, "");
}

function hexToRgba(hex: string, alpha: number): string {
  const v = hex.replace("#", "");
  const r = parseInt(v.substring(0, 2), 16);
  const g = parseInt(v.substring(2, 4), 16);
  const b = parseInt(v.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const polyStyleCache = new Map<string, Style>();
const polyStyle = (color: string) => {
  let st = polyStyleCache.get(color);
  if (!st) {
    st = new Style({ stroke: new Stroke({ color: "#111827", width: 1.3 }), fill: new Fill({ color }) });
    polyStyleCache.set(color, st);
  }
  return st;
};
const iconStyleCache = new Map<string, Style>();
const iconStyle = (penyakit: Case["penyakit"], status: Case["status"]) => {
  const key = `${penyakit}|${status}`;
  let st = iconStyleCache.get(key);
  if (!st) {
    st = new Style({ image: new Icon({ src: makeDivIconSvgDataUrl(penyakit, status), scale: 1, anchor: [0.5, 1] }) });
    iconStyleCache.set(key, st);
  }
  return st;
};

function shade(n: number, max: number): string {
  if (!n) return "rgba(243,244,246,0.85)";
  const cls = ["#FDE68A", "#FDBA74", "#FB923C", "#EA580C", "#991B1B"];
  return cls[Math.min(4, Math.floor(((n - 1) / Math.max(1, max)) * 5))];
}

export function PublicMap({ cases, counts = {}, breakdown = {}, maxCount = 1, height = "620px", onFilterChange }: Props) {
  const countsRef = useRef({ counts, maxCount, breakdown });
  countsRef.current = { counts, maxCount, breakdown };
  const rtSourceRef = useRef<VectorSource | null>(null);
  useEffect(() => { rtSourceRef.current?.changed(); }, [counts, maxCount]);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const caseSourceRef = useRef<VectorSource | null>(null);
  const popupOverlayRef = useRef<Overlay | null>(null);

  const [activeFilters, setActiveFilters] = useState<Set<string>>(
    () => new Set(["dbd", "diarep", "tbc", "hipertensi", "ispa"]),
  );
  const [activeStatus, setActiveStatus] = useState<string>("all");
  // Legenda terlipat di layar sempit supaya tidak menutupi peta.
  // Layar sempit (HP): overlay diringkas. Dipantau lewat matchMedia agar ikut berubah saat layar diputar/diubah ukurannya.
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches);
  const [legendOpen, setLegendOpen] = useState(() => typeof window === "undefined" || !window.matchMedia("(max-width: 640px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = () => { setNarrow(mq.matches); setLegendOpen(!mq.matches); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const totalCases = Object.values(counts).reduce((a, b) => a + b, 0);

  useEffect(() => { onFilterChange?.(activeFilters, activeStatus); }, [activeFilters, activeStatus]);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const extentMercator: Extent = [
      ...fromLonLat([KELURAHAN_BOUNDS[0][1], KELURAHAN_BOUNDS[0][0]]),
      ...fromLonLat([KELURAHAN_BOUNDS[1][1], KELURAHAN_BOUNDS[1][0]]),
    ];

    const osmLayer = new TileLayer({
      source: new OSM(),
      preload: 2,
    });

    const rtSource = new VectorSource();
    rtSourceRef.current = rtSource;
    Object.entries(batasRT).forEach(([rtKey, rtInfo]) => {
      const ring = rtInfo.coords.map(([lat, lng]) => fromLonLat([lng, lat]));
      const poly = new Feature({
        geometry: new Polygon([ring]),
        rtKey,
      });
      const fill = hexToRgba(rtInfo.fill, 0.78);
      const stroke = hexToRgba(rtInfo.fill, 1);
      void fill; void stroke;
      poly.setStyle(() => {
        const n = countsRef.current.counts[rtKey.replace(/-[AB]$/i, "")] || 0;
        return polyStyle(shade(n, countsRef.current.maxCount));
      });
      rtSource.addFeature(poly);

      const labelPos = RT_LABEL_POSITION[rtKey];
      if (labelPos) {
        const [lat, lng] = labelPos;
        const labelPoint = new Feature({ geometry: new Point(fromLonLat([lng, lat])) });
        labelPoint.setStyle(
          new Style({
            text: new Text({
              text: rtLabelFromKey(rtKey),
              font: "800 11px Sansation, sans-serif",
              fill: new Fill({ color: "#111827" }),
              stroke: new Stroke({ color: "rgba(255,255,255,0.9)", width: 2.5 }),
            }),
          }),
        );
        rtSource.addFeature(labelPoint);
      }
      void stroke;
    });
    const rtLayer = new VectorLayer({ source: rtSource });

    const hutanSource = new VectorSource();
    const hutanRing = AREA_HUTAN.map(([lat, lng]) => fromLonLat([lng, lat]));
    const hutanPoly = new Feature({ geometry: new Polygon([hutanRing]) });
    hutanPoly.setStyle(
      new Style({
        stroke: new Stroke({ color: HUTAN_STROKE, width: 2, lineDash: [6, 5] }),
        fill: new Fill({ color: HUTAN_FILL }),
      }),
    );
    hutanSource.addFeature(hutanPoly);
    const hutanLabelPt = new Feature({ geometry: new Point(fromLonLat([HUTAN_LABEL[1], HUTAN_LABEL[0]])) });
    hutanLabelPt.setStyle(
      new Style({
        text: new Text({
          text: "Hutan",
          font: "900 18px Sansation, sans-serif",
          fill: new Fill({ color: HUTAN_STROKE }),
          stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 3 }),
        }),
      }),
    );
    hutanSource.addFeature(hutanLabelPt);
    const hutanLayer = new VectorLayer({ source: hutanSource });

    const kelSource = new VectorSource();
    Object.entries(batasKeduaKelurahan).forEach(([kelName, coords]) => {
      const col = KELURAHAN_COLORS[kelName] ?? KELURAHAN_COLORS["Harapan Baru"];
      const ring = coords.map(([lat, lng]) => fromLonLat([lng, lat]));
      const poly = new Feature({ geometry: new Polygon([ring]) });
      poly.setStyle(
        new Style({
          stroke: new Stroke({ color: col.stroke, width: 4, lineJoin: "round", lineDash: [14, 8] }),
          fill: new Fill({ color: "transparent" }),
          zIndex: 10,
        }),
      );
      kelSource.addFeature(poly);

      const pos = KELURAHAN_BIG_LABEL[kelName];
      if (pos) {
        const lblPoint = new Feature({ geometry: new Point(fromLonLat([pos[1], pos[0]])) });
        lblPoint.setStyle(
          new Style({
            text: new Text({
              text: col.label,
              font: "900 28px Sansation, sans-serif",
              fill: new Fill({ color: col.stroke }),
              stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 4 }),
            }),
          }),
        );
        kelSource.addFeature(lblPoint);
      }
    });
    const kelLayer = new VectorLayer({ source: kelSource });

    const landmarkSource = new VectorSource();
    landmarks.forEach((lm) => {
      const pos = fromLonLat([lm.lng, lm.lat]);
      const f = new Feature({ geometry: new Point(pos), landmark: lm });
      const icons: Record<string, string> = { puskes: "🏥", sekolah: "🏫", masjid: "🕌", pasar: "🏪" };
      const emoji = icons[lm.kategori] || "📍";
      f.setStyle(
        new Style({
          image: new Icon({
            src:
              "data:image/svg+xml;utf8," +
              encodeURIComponent(
                `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
                  <circle cx="16" cy="16" r="15" fill="#562F00" stroke="#FF9644" stroke-width="2"/>
                  <text x="16" y="22" font-size="16" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
                </svg>`,
              ),
            scale: 1,
            anchor: [0.5, 0.5],
          }),
        }),
      );
      landmarkSource.addFeature(f);
    });
    const landmarkLayer = new VectorLayer({ source: landmarkSource });

    const caseSource = new VectorSource();
    const caseLayer = new VectorLayer({ source: caseSource });
    caseSourceRef.current = caseSource;

    const allCoords: [number, number][] = [];
    Object.values(batasKeduaKelurahan).forEach((arr) => arr.forEach((c) => allCoords.push(c)));
    const allMercator = allCoords.map(([lat, lng]) => fromLonLat([lng, lat]));
    const minX = Math.min(...allMercator.map((c) => c[0]));
    const maxX = Math.max(...allMercator.map((c) => c[0]));
    const minY = Math.min(...allMercator.map((c) => c[1]));
    const maxY = Math.max(...allMercator.map((c) => c[1]));
    const pad = 0.10;
    const dx = (maxX - minX) * pad;
    const dy = (maxY - minY) * pad;
    const fitExtent: Extent = [
      minX - dx,
      minY - dy,
      maxX + dx,
      maxY + dy,
    ];

    const view = new View({
      center: fromLonLat([MAP_CENTER[1], MAP_CENTER[0]]),
      zoom: DEFAULT_ZOOM,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      extent: extentMercator,
    });

    const map = new Map({
      target: mapRef.current,
      layers: [osmLayer, rtLayer, hutanLayer, kelLayer, landmarkLayer, caseLayer],
      view,
      controls: [],
    });
    view.fit(fitExtent, { size: map.getSize() });

    setTimeout(() => {
      if (!map.getSize()) map.updateSize();
      view.fit(fitExtent, { size: map.getSize() });
    }, 80);

    // Elemen popup dibuat lewat DOM (bukan JSX) karena OpenLayers memindahkannya ke kontainer overlay;
    // jika dikelola React, penghapusan komponen peta menyebabkan layar putih (removeChild error).
    const popupEl = document.createElement("div");
    popupEl.className = "ol-popup";
    popupEl.style.display = "none";
    popupEl.innerHTML = '<button class="ol-popup-closer" type="button" aria-label="close popup">✕</button><div class="ol-popup-content"></div>';
    const popupCloser = popupEl.querySelector<HTMLButtonElement>(".ol-popup-closer")!;
    const overlay = new Overlay({
      element: popupEl,
      autoPan: { animation: { duration: 250 }, margin: 40 },
      positioning: "bottom-center",
      stopEvent: true,
    });
    map.addOverlay(overlay);
    popupOverlayRef.current = overlay;

    const showPopup = (coord: any) => {
      popupEl.style.display = "block";
      overlay.setPosition(coord);
    };
    const hidePopup = () => {
      popupEl.style.display = "none";
      overlay.setPosition(undefined);
    };

    popupCloser.onclick = () => {
      hidePopup();
      popupCloser.blur();
    };

    map.on("singleclick", (evt) => {
      const feature = map.forEachFeatureAtPixel(evt.pixel, (f) => f, {
        layerFilter: (l) => l === landmarkLayer || l === caseLayer || l === rtLayer,
      });
      if (!feature) {
        hidePopup();
        return;
      }
      const props = feature.getProperties();
      let html = "";
      if (props.landmark) {
        const lm = props.landmark;
        html = `<div class="popup-card"><strong>${lm.nama}</strong><div class="meta">${lm.desc}</div><div class="meta" style="margin-top:4px;text-transform:capitalize;">${lm.kategori}</div></div>`;
      } else if (props.caseData) {
        const c = props.caseData;
        const cfg = DISEASE_CONFIG[c.penyakit as keyof typeof DISEASE_CONFIG];
        const scfg = STATUS_CONFIG[c.status as keyof typeof STATUS_CONFIG];
        html = `<div class="popup-card">
          <strong>${c.nama}</strong>
          <div class="meta">${cfg.name} · ${c.usia} thn</div>
          <div class="meta">RT ${c.rt} · ${c.kel ?? ""} · ${formatDate(c.tanggal)}</div>
          <span class="badge badge-${c.status}">${scfg.label}</span>
        </div>`;
      } else if (props.rtKey) {
        const kel = props.rtKey.startsWith("HB-") ? "Harapan Baru" : "Rapak Dalam";
        const rows = Object.entries(countsRef.current.breakdown[props.rtKey.replace(/-[AB]$/i, "")] || {}).sort((a, b) => b[1] - a[1]);
        const total = rows.reduce((a, [, n]) => a + n, 0);
        const list = rows.length
          ? `<ul class="popup-list">${rows.map(([k, n]) => `<li><i style="background:${DISEASE_CONFIG[k]?.color ?? "#999"}"></i><b>${n}</b> kasus ${DISEASE_CONFIG[k]?.name ?? k}</li>`).join("")}</ul>${rows.length > 1 ? `<div class="meta popup-total">Total ${total} kasus</div>` : ""}`
          : `<div class="meta" style="margin-top:4px;">Belum ada kasus</div>`;
        html = `<div class="popup-card"><strong>${rtLabelFromKey(props.rtKey)}</strong><div class="meta">Kelurahan ${kel}</div>${list}</div>`;
      }
      if (html) {
        popupEl.querySelector(".ol-popup-content")!.innerHTML = html;
        showPopup(evt.coordinate);
      }
    });

    mapInstance.current = map;
    return () => {
      map.removeOverlay(overlay);
      map.setTarget(undefined);
      mapInstance.current = null;
    };
  }, []);

  // Polling Supabase menghasilkan array baru tiap 30 detik; marker hanya dibangun ulang bila isinya berubah.
  const casesSig = useMemo(() => cases.map((c) => `${c.id}:${c.penyakit}:${c.status}`).join("|"), [cases]);
  useEffect(() => {
    const src = caseSourceRef.current;
    if (!src) return;
    src.clear();
    cases
      .filter((c) => activeFilters.has(c.penyakit))
      .filter((c) => activeStatus === "all" || c.status === activeStatus)
      .forEach((c) => {
        const pos = fromLonLat([c.lng, c.lat]);
        const f = new Feature({ geometry: new Point(pos), caseData: c });
        f.setStyle(iconStyle(c.penyakit, c.status));
        src.addFeature(f);
      });
  }, [casesSig, activeFilters, activeStatus]);

  const toggleFilter = (key: string) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <span
          style={{
            fontSize: ".78rem",
            fontWeight: 700,
            color: "var(--brown-55)",
            fontFamily: "var(--font-display)",
          }}
        >
          PENYAKIT:
        </span>
        {Object.entries(DISEASE_CONFIG).map(([key, cfg]) => (
          <button
            key={key}
            onClick={() => toggleFilter(key)}
            style={{
              padding: "5px 12px",
              borderRadius: 99,
              fontSize: ".75rem",
              fontWeight: 700,
              cursor: "pointer",
              border: `1.5px solid ${activeFilters.has(key) ? "#562F00" : "rgba(86,47,0,.3)"}`,
              background: activeFilters.has(key) ? "#FF9644" : "transparent",
              color: "var(--brown)",
              fontFamily: "var(--font-body)",
            }}
          >
            {cfg.name}
          </button>
        ))}
        <span
          style={{
            fontSize: ".78rem",
            fontWeight: 700,
            color: "var(--brown-55)",
            fontFamily: "var(--font-display)",
            marginLeft: 8,
          }}
        >
          STATUS:
        </span>
        {["all", "aktif", "sembuh", "pantau"].map((s) => (
          <button
            key={s}
            onClick={() => setActiveStatus(s)}
            style={{
              padding: "5px 12px",
              borderRadius: 99,
              fontSize: ".75rem",
              fontWeight: 700,
              cursor: "pointer",
              border: `1.5px solid ${activeStatus === s ? "#562F00" : "rgba(86,47,0,.3)"}`,
              background: activeStatus === s ? "var(--brown)" : "transparent",
              color: activeStatus === s ? "var(--cream)" : "var(--brown)",
              fontFamily: "var(--font-body)",
            }}
          >
            {s === "all" ? "Semua" : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      <div
        style={{
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          boxShadow: "0 24px 60px var(--brown-14)",
          border: "1px solid var(--brown-14)",
          position: "relative",
        }}
      >
        <div ref={mapRef} data-lenis-prevent style={{ height, width: "100%" }} />
        {/* Overlay atas: dua penanda dalam satu baris yang boleh turun ke baris berikutnya (tidak saling menimpa). */}
        <div style={{ position: "absolute", top: 12, left: 12, right: 12, zIndex: 410, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start", pointerEvents: "none" }}>
          <div
            style={{
              pointerEvents: "auto", maxWidth: "100%",
              background: "var(--cream-70)", backdropFilter: "blur(6px)", padding: "8px 14px", borderRadius: 99,
              fontSize: ".75rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap",
              boxShadow: "0 8px 20px var(--brown-14)", fontFamily: "var(--font-display)",
            }}
          >
            Loa Janan Ilir →{" "}
            <span style={{ color: "var(--orange)" }}>Harapan Baru · Rapak Dalam</span>
          </div>
          <div
            style={{
              pointerEvents: "auto", maxWidth: "100%",
              background: "rgba(139,92,246,0.12)", border: "1px solid rgba(139,92,246,0.35)", color: "#5B21B6",
              padding: "6px 12px", borderRadius: 99, fontSize: ".7rem", fontWeight: 800, display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {narrow ? "🌳 Area Hutan" : "🌳 Area Hutan · Lindungi Kawasan Hijau"}
          </div>
        </div>

        {/* Overlay bawah: jumlah kasus di kiri, legenda di kanan. wrap-reverse: bila sempit, legenda pindah ke atas jumlah kasus. */}
        <div style={{ position: "absolute", bottom: 12, left: 12, right: 12, zIndex: 410, display: "flex", flexWrap: "wrap-reverse", gap: 8, alignItems: "flex-end", justifyContent: "space-between", pointerEvents: "none" }}>
          <div
            style={{
              pointerEvents: "auto", background: "var(--brown)", color: "var(--peach)", padding: "7px 14px", borderRadius: 99,
              fontSize: ".7rem", display: "flex", alignItems: "center", gap: 8,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--orange)", display: "inline-block" }} />
            {totalCases} kasus{narrow ? "" : ` · ${Object.keys(batasRT).length} Wilayah RT`}
          </div>
          <div
            style={{
              pointerEvents: "auto", marginLeft: "auto", background: "rgba(255,255,255,0.88)", padding: "8px 12px", borderRadius: 12,
              fontSize: ".68rem", fontWeight: 700, color: "#374151", lineHeight: 1.6, maxWidth: 230, boxShadow: "0 6px 18px rgba(0,0,0,0.10)",
            }}
          >
            <button
              type="button"
              onClick={() => setLegendOpen((o) => !o)}
              aria-expanded={legendOpen}
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", font: "inherit", color: "#562F00", display: "flex", width: "100%", justifyContent: "space-between", gap: 10 }}
            >
              <span>📋 LEGENDA WARNA</span>
              <span aria-hidden>{legendOpen ? "▾" : "▸"}</span>
            </button>
            {legendOpen && (
              <div style={{ marginTop: 4 }}>
                Setiap poligon warna mewakili 1 RT yang berbeda. Data mengikuti referensi Peta QGIS Puskesmas Harapan Baru Tahun 2026.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
