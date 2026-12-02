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
import { Style, Fill, Stroke, Text, Icon, Circle as CircleStyle } from "ol/style";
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
import { diseaseMarkerColor, diseaseMarkerRadius } from "../../utils/mapHelpers";

interface Props {
  cases: Case[];
}

function rtLabelFromKey(k: string): string {
  const clean = k.replace("HB-", "").replace("RD-", "");
  return clean.replace(/-[AB]$/i, "");
}

function hexToRgbaRt(hex: string, alpha: number): string {
  const v = hex.replace("#", "");
  const r = parseInt(v.substring(0, 2), 16);
  const g = parseInt(v.substring(2, 4), 16);
  const b = parseInt(v.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function hexToRgba(color: string, alpha: number): string {
  if (color.startsWith("rgba(") || color.startsWith("rgb(")) return color;
  if (color.startsWith("#") && color.length === 7) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return color;
}

export function VideotronMap({ cases }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const caseSourceRef = useRef<VectorSource | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipOverlayRef = useRef<Overlay | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const extentMercator: Extent = [
      ...fromLonLat([KELURAHAN_BOUNDS[0][1], KELURAHAN_BOUNDS[0][0]]),
      ...fromLonLat([KELURAHAN_BOUNDS[1][1], KELURAHAN_BOUNDS[1][0]]),
    ];

    const osmLayer = new TileLayer({ source: new OSM() });

    const rtSource = new VectorSource();
    Object.entries(batasRT).forEach(([rtKey, rtInfo]) => {
      const ring = rtInfo.coords.map(([lat, lng]) => fromLonLat([lng, lat]));
      const poly = new Feature({ geometry: new Polygon([ring]) });
      poly.setStyle(
        new Style({
          stroke: new Stroke({ color: "#111827", width: 1.2 }),
          fill: new Fill({ color: hexToRgbaRt(rtInfo.fill, 0.82) }),
        }),
      );
      rtSource.addFeature(poly);
      const labelPos = RT_LABEL_POSITION[rtKey];
      if (labelPos) {
        const [lat, lng] = labelPos;
        const labelF = new Feature({ geometry: new Point(fromLonLat([lng, lat])) });
        labelF.setStyle(
          new Style({
            text: new Text({
              text: rtLabelFromKey(rtKey),
              font: "800 11px Sansation, sans-serif",
              fill: new Fill({ color: "#111827" }),
              stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 3 }),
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
        stroke: new Stroke({ color: HUTAN_STROKE, width: 2.5, lineDash: [6, 5] }),
        fill: new Fill({ color: HUTAN_FILL }),
      }),
    );
    hutanSource.addFeature(hutanPoly);
    const hutanLabelPt = new Feature({ geometry: new Point(fromLonLat([HUTAN_LABEL[1], HUTAN_LABEL[0]])) });
    hutanLabelPt.setStyle(
      new Style({
        text: new Text({
          text: "Hutan",
          font: "900 22px Sansation, sans-serif",
          fill: new Fill({ color: HUTAN_STROKE }),
          stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 4 }),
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
          stroke: new Stroke({
            color: col.stroke,
            width: 4.5,
            lineJoin: "round",
            lineDash: [16, 9],
          }),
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
              font: "900 34px Sansation, sans-serif",
              fill: new Fill({ color: col.stroke }),
              stroke: new Stroke({ color: "rgba(255,255,255,0.95)", width: 5 }),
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
          text: new Text({
            text: emoji,
            font: "18px sans-serif",
            // drop shadow
            stroke: new Stroke({ color: "rgba(0,0,0,.4)", width: 3 }),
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
    Object.values(batasKeduaKelurahan).forEach((arr) =>
      arr.forEach((c) => allCoords.push(c)),
    );
    const allMercator = allCoords.map(([lat, lng]) => fromLonLat([lng, lat]));
    const minX = Math.min(...allMercator.map((c) => c[0]));
    const maxX = Math.max(...allMercator.map((c) => c[0]));
    const minY = Math.min(...allMercator.map((c) => c[1]));
    const maxY = Math.max(...allMercator.map((c) => c[1]));
    const pad = 0.05;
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
      zoom: DEFAULT_ZOOM + 1,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      extent: extentMercator,
    });

    const map = new Map({
      target: mapRef.current,
      layers: [osmLayer, rtLayer, hutanLayer, kelLayer, landmarkLayer, caseLayer],
      view,
      controls: [],
      interactions: [],
    });

    setTimeout(() => {
      if (!map.getSize()) map.updateSize();
      view.fit(fitExtent, { size: map.getSize() });
    }, 80);

    const tooltipEl = tooltipRef.current!;
    const tooltipOverlay = new Overlay({
      element: tooltipEl,
      offset: [0, -8],
      positioning: "bottom-center",
      stopEvent: false,
      insertFirst: false,
    });
    map.addOverlay(tooltipOverlay);
    tooltipOverlayRef.current = tooltipOverlay;

    let hoveringLandmark: any = null;
    let hoveringCase: any = null;

    map.on("pointermove", (evt) => {
      const pixel = evt.pixel;
      const feat = map.forEachFeatureAtPixel(
        pixel,
        (f) => f,
        {
          layerFilter: (l) => l === landmarkLayer || l === caseLayer,
        },
      );
      if (feat) {
        const lm = feat.get("landmark");
        const cs = feat.get("caseData");
        if (lm) {
          if (hoveringLandmark !== lm.id) {
            hoveringLandmark = lm.id;
            hoveringCase = null;
            tooltipEl.textContent = lm.nama;
            tooltipEl.style.display = "block";
            tooltipOverlay.setPosition(evt.coordinate);
          }
        } else if (cs) {
          if (hoveringCase !== cs.id) {
            hoveringCase = cs.id;
            hoveringLandmark = null;
            tooltipEl.textContent = `${cs.nama} · RT ${cs.rt} · ${cs.kel ?? ""}`;
            tooltipEl.style.display = "block";
            tooltipOverlay.setPosition(evt.coordinate);
          }
        }
        return;
      }
      hoveringLandmark = null;
      hoveringCase = null;
      tooltipEl.style.display = "none";
      tooltipOverlay.setPosition(undefined);
    });

    const t = setInterval(() => {
      try {
        map.updateSize();
      } catch {}
    }, 2000);

    mapInstance.current = map;
    return () => {
      clearInterval(t);
      map.setTarget(undefined);
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    const src = caseSourceRef.current;
    if (!src) return;
    src.clear();
    cases.forEach((c) => {
      const color = diseaseMarkerColor(c.status);
      const radius = diseaseMarkerRadius(c.status);
      const pos = fromLonLat([c.lng, c.lat]);
      const f = new Feature({
        geometry: new Point(pos),
        caseData: c,
      });
      f.setStyle(
        new Style({
          image: new CircleStyle({
            radius: radius * 2.2,
            fill: new Fill({ color: hexToRgba(color, 0.92) }),
            stroke: new Stroke({ color: "#FFFDF1", width: 2 }),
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
        style={{
          height: "100%",
          width: "100%",
          background: "var(--peach)",
        }}
      />
      <div
        ref={tooltipRef}
        style={{
          display: "none",
          position: "absolute",
          pointerEvents: "none",
          padding: "2px 8px",
          background: "#562F00",
          color: "#FFFDF1",
          borderRadius: 6,
          fontSize: "11px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          border: "1px solid #FF9644",
          fontFamily: "var(--font-display)",
        }}
      />
    </>
  );
}
