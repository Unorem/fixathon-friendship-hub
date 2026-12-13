import "leaflet/dist/leaflet.css";

import type { FeatureCollection } from "geojson";
import type { CircleMarker, LayerGroup, Map as LeafletMap, Marker, TileLayer } from "leaflet";
import { useEffect, useRef, useState } from "react";

import type { Klass } from "@/lib/hydro/types";
import { useLanguage } from "./LanguageProvider";

type Leaflet = typeof import("leaflet");

export type MapPoint = {
  id: string;
  lat: number;
  lon: number;
  cls: Klass;
  radius: number;
  title: string;
  sub: string;
};

export type MapTarget =
  | { kind: "bounds"; south: number; west: number; north: number; east: number }
  | { kind: "point"; lat: number; lon: number };

export const EUROPE: MapTarget = { kind: "bounds", south: 35, west: -11, north: 67, east: 30 };

// The canvas takes its colours from the design tokens in styles.css.
const FILL_TOKEN: Record<Klass, string> = {
  promising: "--map-promising",
  uncertain: "--map-uncertain",
  check: "--map-check",
  unsuitable: "--map-excluded",
};

type Dot = { marker: CircleMarker; radius: number };

/** Dots grow as the user zooms in, so close-up plants are easy to hit. */
function zoomScale(zoom: number): number {
  return Math.min(2.2, Math.max(0.8, 0.8 + (zoom - 4) * 0.2));
}

function tooltip(point: MapPoint): HTMLElement {
  const el = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = point.title;
  el.append(b, document.createElement("br"), point.sub);
  return el;
}

/** Europe map with one dot per plant. Leaflet loads in the browser only. */
export function MapView({
  points,
  geo,
  target,
  tiles,
  selected,
  onSelect,
}: {
  points: MapPoint[];
  geo: FeatureCollection | undefined;
  target: MapTarget;
  tiles: boolean;
  selected: { lat: number; lon: number } | null;
  onSelect: (id: string) => void;
}) {
  const { t } = useLanguage();
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef<LayerGroup | null>(null);
  const dots = useRef<Dot[]>([]);
  const ring = useRef<Marker | null>(null);
  const tileLayer = useRef<TileLayer | null>(null);
  const select = useRef(onSelect);
  const [leaflet, setLeaflet] = useState<Leaflet | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let alive = true;
    void import("leaflet").then((m) => {
      if (alive) setLeaflet(() => m.default);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!leaflet || !container.current) return;
    const m = leaflet.map(container.current, {
      preferCanvas: true,
      zoomControl: false,
      minZoom: 3,
      maxZoom: 13,
      maxBounds: [
        [24, -34],
        [78, 74],
      ],
      maxBoundsViscosity: 1,
    });
    m.fitBounds([
      [35, -11],
      [67, 30],
    ]);
    leaflet.control.scale({ position: "bottomright", imperial: false, maxWidth: 110 }).addTo(m);
    m.on("zoomend", () => {
      const scale = zoomScale(m.getZoom());
      for (const dot of dots.current) dot.marker.setRadius(dot.radius * scale);
    });
    map.current = m;
    markers.current = leaflet.layerGroup().addTo(m);
    tileLayer.current = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 13,
      className: "map-tiles-warm",
    });
    setReady(true);
    return () => {
      m.remove();
      map.current = null;
      markers.current = null;
      tileLayer.current = null;
      ring.current = null;
      dots.current = [];
      setReady(false);
    };
  }, [leaflet]);

  useEffect(() => {
    const m = map.current;
    if (!leaflet || !ready || !m) return;
    const attribution = t("Gränser: Natural Earth");
    m.attributionControl.addAttribution(attribution);
    const zoom = leaflet.control
      .zoom({ position: "topright", zoomInTitle: t("Zooma in"), zoomOutTitle: t("Zooma ut") })
      .addTo(m);
    return () => {
      zoom.remove();
      m.attributionControl.removeAttribution(attribution);
    };
  }, [leaflet, ready, t]);

  // Country shapes: filled land on the plain map, borders only over the street map.
  useEffect(() => {
    const el = container.current;
    if (!leaflet || !ready || !map.current || !geo || !el) return;
    const css = getComputedStyle(el);
    const outline = leaflet
      .geoJSON(geo, {
        style: {
          color: css.getPropertyValue("--map-border").trim(),
          weight: tiles ? 1.2 : 0.9,
          fillColor: css.getPropertyValue("--map-land").trim(),
          fillOpacity: tiles ? 0 : 1,
        },
        interactive: false,
      })
      .addTo(map.current);
    outline.bringToBack();
    return () => {
      outline.remove();
    };
  }, [leaflet, ready, geo, tiles]);

  useEffect(() => {
    const group = markers.current;
    const el = container.current;
    const m = map.current;
    if (!leaflet || !ready || !group || !el || !m) return;
    const css = getComputedStyle(el);
    const fill: Record<Klass, string> = {
      promising: css.getPropertyValue(FILL_TOKEN.promising).trim(),
      uncertain: css.getPropertyValue(FILL_TOKEN.uncertain).trim(),
      check: css.getPropertyValue(FILL_TOKEN.check).trim(),
      unsuitable: css.getPropertyValue(FILL_TOKEN.unsuitable).trim(),
    };
    const stroke = css.getPropertyValue("--map-stroke").trim();
    const hover = css.getPropertyValue("--map-selected").trim();
    const scale = zoomScale(m.getZoom());
    group.clearLayers();
    const next: Dot[] = [];
    for (const p of points) {
      const out = p.cls === "unsuitable";
      const weight = out ? 0.5 : 1;
      const marker = leaflet.circleMarker([p.lat, p.lon], {
        radius: p.radius * scale,
        color: stroke,
        weight,
        fillColor: fill[p.cls],
        fillOpacity: out ? 0.75 : 0.9,
      });
      marker.on("click", () => select.current(p.id));
      marker.on("mouseover", () => marker.setStyle({ color: hover, weight: 2.5 }));
      marker.on("mouseout", () => marker.setStyle({ color: stroke, weight }));
      marker.bindTooltip(() => tooltip(p), { direction: "top", offset: [0, -6] });
      marker.addTo(group);
      next.push({ marker, radius: p.radius });
    }
    dots.current = next;
  }, [leaflet, ready, points]);

  // The chosen plant gets a pulsing ring, drawn apart from the dots so a click redraws nothing else.
  useEffect(() => {
    const m = map.current;
    if (!leaflet || !ready || !m || !selected) return;
    const marker = leaflet
      .marker([selected.lat, selected.lon], {
        icon: leaflet.divIcon({ className: "map-ring", iconSize: [44, 44] }),
        interactive: false,
        keyboard: false,
      })
      .addTo(m);
    ring.current = marker;
    return () => {
      marker.remove();
      ring.current = null;
    };
  }, [leaflet, ready, selected]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target.kind === "bounds") {
      m.flyToBounds(
        [
          [target.south, target.west],
          [target.north, target.east],
        ],
        { animate, duration: 0.9 },
      );
    } else {
      m.flyTo([target.lat, target.lon], Math.max(m.getZoom(), 8), { animate, duration: 0.9 });
    }
  }, [ready, target]);

  useEffect(() => {
    const m = map.current;
    const layer = tileLayer.current;
    if (!ready || !m || !layer) return;
    if (tiles) layer.addTo(m);
    else layer.remove();
  }, [ready, tiles]);

  return <div ref={container} className="absolute inset-0 z-0 bg-map-water!" />;
}
