import { useEffect, useRef } from "react";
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
import { fromLonLat, toLonLat } from "ol/proj";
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
import {
  makeDivIconSvgDataUrl,
  pickMarkerSvgDataUrl,
} from "../../utils/mapHelpers";
import { formatDate } from "../../utils/format";

interface Props {
  cases: Case[];
  selectedRt: string | null;
  onRtPick: (key: string) => void;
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

export function NurseMap({
  cases,
  selectedRt,
  onRtPick,
}: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const rtSourceRef = useRef<VectorSource | null>(null);
  const countsRef = useRef<Record<string, number>>({});
  const maxRef = useRef(1);
  const selRef = useRef<string | null>(null);
  const caseSourceRef = useRef<VectorSource | null>(null);
  const caseLayerRef = useRef<VectorLayer | null>(null);
  const pickSourceRef = useRef<VectorSource | null>(null);
  const popupOverlayRef = useRef<Overlay | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const extentMercator: Extent = [
      ...fromLonLat([KELURAHAN_BOUNDS[0][1], KELURAHAN_BOUNDS[0][0]]),
      ...fromLonLat([KELURAHAN_BOUNDS[1][1], KELURAHAN_BOUNDS[1][0]]),
    ];

    const osmLayer = new TileLayer({ source: new OSM() });

    const rtSource = new VectorSource();
    rtSourceRef.current = rtSource;
    Object.entries(batasRT).forEach(([rtKey, rtInfo]) => {
      const ring = rtInfo.coords.map(([lat, lng]) => fromLonLat([lng, lat]));
      const poly = new Feature({ geometry: new Polygon([ring]) });
      poly.set("rtKey", rtKey);
      poly.setStyle(() => {
        const n = countsRef.current[rtKey] || 0;
        const sel = selRef.current === rtKey;
        const cls = ["#FDE68A", "#FDBA74", "#FB923C", "#EA580C", "#991B1B"];
        const base = n ? cls[Math.min(4, Math.floor(((n - 1) / Math.max(1, maxRef.current)) * 5))] : "rgba(243,244,246,0.85)";
        return new Style({
          stroke: new Stroke({ color: sel ? "#1D4ED8" : "#111827", width: sel ? 4 : 1.2 }),
          fill: new Fill({ color: sel ? "rgba(59,130,246,0.45)" : base }),
        });
      });
      rtSource.addFeature(poly);

      const labelPos = RT_LABEL_POSITION[rtKey];
      if (labelPos) {
        const [lat, lng] = labelPos;
        const labelF = new Feature({ geometry: new Point(fromLonLat([lng, lat])) });
        labelF.setStyle(() =>
          new Style({
            text: new Text({
              text: rtLabelFromKey(rtKey) + (countsRef.current[rtKey] ? `\n${countsRef.current[rtKey]} kasus` : ""),
              font: "800 10px Sansation, sans-serif",
              fill: new Fill({ color: "#111827" }),
              stroke: new Stroke({ color: "rgba(255,255,255,0.92)", width: 2.5 }),
            }),
          }),
        );
        rtSource.addFeature(labelF);
      }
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
          font: "900 14px Sansation, sans-serif",
          fill: new Fill({ color: HUTAN_STROKE }),
          stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 3 }),
        }),
      }),
    );
    hutanSource.addFeature(hutanLabelPt);
    const hutanLayer = new VectorLayer({ source: hutanSource });

    const kelSource = new VectorSource();
    Object.entries(batasKeduaKelurahan).forEach(([kelName, coords]) => {
      const col =
        KELURAHAN_COLORS[kelName] ?? KELURAHAN_COLORS["Harapan Baru"];
      const ring = coords.map(([lat, lng]) => fromLonLat([lng, lat]));
      const poly = new Feature({ geometry: new Polygon([ring]) });
      poly.setStyle(
        new Style({
          stroke: new Stroke({ color: col.stroke, width: 4, lineJoin: "round", lineDash: [14, 8] }),
          fill: new Fill({ color: "transparent" }),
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
              font: "900 22px Sansation, sans-serif",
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
    const landmarkEmoji: Record<string, string> = {
      puskes: "🏥",
      sekolah: "🏫",
      masjid: "🕌",
      pasar: "🏪",
    };
    landmarks.forEach((lm) => {
      const pos = fromLonLat([lm.lng, lm.lat]);
      const f = new Feature({ geometry: new Point(pos), landmark: lm });
      const emoji = landmarkEmoji[lm.kategori] || "📍";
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
    caseLayerRef.current = caseLayer;

    const pickSource = new VectorSource();
    const pickLayer = new VectorLayer({ source: pickSource });
    pickSourceRef.current = pickSource;

    const allCoords: [number, number][] = [];
    Object.values(batasKeduaKelurahan).forEach((arr) =>
      arr.forEach((c) => allCoords.push(c)),
    );
    const allMercator = allCoords.map(([lat, lng]) => fromLonLat([lng, lat]));
    const minX = Math.min(...allMercator.map((c) => c[0]));
    const maxX = Math.max(...allMercator.map((c) => c[0]));
    const minY = Math.min(...allMercator.map((c) => c[1]));
    const maxY = Math.max(...allMercator.map((c) => c[1]));
    const pad = 0.08;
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
      layers: [osmLayer, rtLayer, hutanLayer, kelLayer, landmarkLayer, caseLayer, pickLayer],
      view,
      controls: [],
    });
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
      autoPan: { animation: { duration: 250 } },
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
    popupCloser.onclick = () => hidePopup();

    map.on("singleclick", (evt) => {
      hidePopup();
      let best: string | null = null, bestArea = Infinity;
      rtSource.getFeaturesAtCoordinate(evt.coordinate).forEach((f) => {
        const k = f.get("rtKey") as string | undefined;
        const g = f.getGeometry() as Polygon | undefined;
        if (k && g && g.getArea() < bestArea) { best = k; bestArea = g.getArea(); }
      });
      if (best) onRtPick(best);
    });

    mapInstance.current = map;
    return () => {
      map.removeOverlay(overlay);
      map.setTarget(undefined);
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    const c: Record<string, number> = {};
    cases.forEach((x) => {
      const k = `${(x.kel || "").startsWith("Harapan") ? "HB" : "RD"}-RT ${x.rt}`;
      c[k] = (c[k] || 0) + 1;
    });
    countsRef.current = c;
    maxRef.current = Math.max(1, ...Object.values(c));
    rtSourceRef.current?.changed();
  }, [cases]);

  useEffect(() => {
    selRef.current = selectedRt;
    rtSourceRef.current?.changed();
  }, [selectedRt]);

  useEffect(() => {
    const src = caseSourceRef.current;
    if (!src) return;
    src.clear();
    cases.forEach((c) => {
      const pos = fromLonLat([c.lng, c.lat]);
      const f = new Feature({ geometry: new Point(pos), caseData: c });
      const dataUrl = makeDivIconSvgDataUrl(c.penyakit, c.status);
      f.setStyle(
        new Style({
          image: new Icon({
            src: dataUrl,
            scale: 1,
            anchor: [0.5, 1],
          }),
        }),
      );
      src.addFeature(f);
    });
  }, [cases]);

  return (
    <>
      <div
        ref={mapRef}
        style={{ height: "100%", width: "100%", minHeight: 420 }}
      />
    </>
  );
}
