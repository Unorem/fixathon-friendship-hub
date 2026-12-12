import "leaflet/dist/leaflet.css";

import type { FeatureCollection } from "geojson";
import type { LayerGroup, Map as LeafletMap, TileLayer } from "leaflet";
import { useEffect, useRef, useState } from "react";

import type { Klass } from "@/lib/hydro/types";

type Leaflet = typeof import("leaflet");

export type MapPoint = {
  id: string;
  lat: number;
  lon: number;
  cls: Klass;
  radius: number;
  title: string;
  sub: string;
  selected: boolean;
};

export type MapTarget =
  | { kind: "bounds"; south: number; west: number; north: number; east: number }
  | { kind: "point"; lat: number; lon: number };

export const EUROPE: MapTarget = { kind: "bounds", south: 35, west: -11, north: 67, east: 30 };

// Marker colours are drawn on a canvas, which needs literal colour values.
const FILL: Record<Klass, string> = {
  promising: "#1f9d62",
  uncertain: "#e6b422",
  unsuitable: "#c6d0d2",
};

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
  onSelect,
}: {
  points: MapPoint[];
  geo: FeatureCollection | undefined;
  target: MapTarget;
  tiles: boolean;
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef<LayerGroup | null>(null);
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
      maxZoom: 12,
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
    m.attributionControl.addAttribution("Gränser: Natural Earth");
    leaflet.control.zoom({ position: "bottomright" }).addTo(m);
    map.current = m;
    markers.current = leaflet.layerGroup().addTo(m);
    tileLayer.current = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 12,
      opacity: 0.55,
    });
    setReady(true);
    return () => {
      m.remove();
      map.current = null;
      markers.current = null;
      tileLayer.current = null;
      setReady(false);
    };
  }, [leaflet]);

  useEffect(() => {
    if (!leaflet || !ready || !map.current || !geo) return;
    const outline = leaflet
      .geoJSON(geo, {
        style: { color: "#b9c6cb", weight: 0.8, fillColor: "#f4f1ea", fillOpacity: 1 },
        interactive: false,
      })
      .addTo(map.current);
    outline.bringToBack();
    return () => {
      outline.remove();
    };
  }, [leaflet, ready, geo]);

  useEffect(() => {
    const group = markers.current;
    if (!leaflet || !ready || !group) return;
    group.clearLayers();
    for (const p of points) {
      const out = p.cls === "unsuitable";
      const marker = leaflet.circleMarker([p.lat, p.lon], {
        radius: p.selected ? p.radius + 3 : p.radius,
        color: p.selected ? "#000" : "#fff",
        weight: p.selected ? 2.5 : 0.7,
        fillColor: FILL[p.cls],
        fillOpacity: out ? 0.7 : 0.92,
      });
      marker.on("click", () => select.current(p.id));
      marker.bindTooltip(() => tooltip(p));
      marker.addTo(group);
    }
  }, [leaflet, ready, points]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    if (target.kind === "bounds") {
      m.fitBounds([
        [target.south, target.west],
        [target.north, target.east],
      ]);
    } else {
      m.setView([target.lat, target.lon], Math.max(m.getZoom(), 7));
    }
  }, [ready, target]);

  useEffect(() => {
    const m = map.current;
    const layer = tileLayer.current;
    if (!ready || !m || !layer) return;
    if (tiles) layer.addTo(m);
    else layer.remove();
  }, [ready, tiles]);

  return <div ref={container} className="absolute inset-0 z-0 bg-map-water" />;
}
