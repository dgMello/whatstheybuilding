import { useEffect, useMemo, useRef } from "react";
import mapboxgl, { STYLE, applyBasemapConfig } from "./mapbox.js";
import { CITY } from "../city.config.js";
import { BASINS, basinOf } from "../data/watershed.js";

// Which watershed each part of town drains to (USGS), with the streams and
// ponds the water runs through (OpenStreetMap). Underground stretches of a
// stream are dashed. A tap drops the pin at that spot, or selects the named
// stream or pond under it.

const WATER = "#1F6FB2";
const fc = (features) => ({ type: "FeatureCollection", features });
const feature = (properties, type, coordinates) => ({ type: "Feature", properties, geometry: { type, coordinates } });

function toGeoJSON(data) {
  return {
    areas: fc(data.areas.map((a) => feature({ name: a.name, color: basinOf(a.huc12)?.color || "#8A8F98" }, "MultiPolygon", a.shape))),
    town: fc(data.town.map((poly) => feature({}, "Polygon", poly))),
    streams: fc(data.streams.map((s) => feature({ name: s.name || "", under: !!s.under }, "MultiLineString", s.lines))),
    ponds: fc(data.ponds.map((p) => feature({ name: p.name || "" }, "MultiPolygon", p.shape))),
  };
}

function boundsOf(coords) {
  const b = new mapboxgl.LngLatBounds();
  const walk = (c) => (typeof c[0] === "number" ? b.extend(c) : c.forEach(walk));
  walk(coords);
  return b;
}

const named = (name) => ["==", ["get", "name"], name || "\u0000"];

export default function WatershedMap({ data, place, water, onPick, onWater, height }) {
  const el = useRef(null);
  const map = useRef(null);
  const pin = useRef(null);
  const cb = useRef({});
  cb.current = { onPick, onWater };
  const geo = useMemo(() => toGeoJSON(data), [data]);
  const townBounds = useMemo(() => boundsOf(data.town), [data]);
  const waterRef = useRef(water);
  waterRef.current = water;

  useEffect(() => {
    const m = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      bounds: townBounds,
      fitBoundsOptions: { padding: 24 },
      pitch: 0,
      customAttribution: "Drainage areas: USGS · Water © OpenStreetMap contributors",
    });
    map.current = m;
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    m.on("style.load", () => {
      applyBasemapConfig(m);
      for (const [id, d] of Object.entries(geo)) m.addSource(`ws-${id}`, { type: "geojson", data: d });
      const add = (id, type, source, paint, extra = {}) => m.addLayer({ id, type, source: `ws-${source}`, slot: "middle", paint, ...extra });
      const round = { layout: { "line-cap": "round", "line-join": "round" } };
      const width = (k) => ["interpolate", ["linear"], ["zoom"], 11, 1.2 * k, 15, 3 * k, 18, 5 * k];
      add("ws-area-fill", "fill", "areas", { "fill-color": ["get", "color"], "fill-opacity": 0.24 });
      add("ws-area-line", "line", "areas", { "line-color": ["get", "color"], "line-width": 2, "line-opacity": 0.85 }, round);
      add("ws-town-line", "line", "town", { "line-color": "#17191C", "line-width": 2, "line-dasharray": [3, 2] });
      add("ws-ponds", "fill", "ponds", { "fill-color": WATER, "fill-opacity": 0.75 });
      add("ws-sel-pond", "line", "ponds", { "line-color": "#F2B705", "line-width": 4 }, { filter: named(waterRef.current) });
      add("ws-sel-stream", "line", "streams", { "line-color": "#F2B705", "line-width": width(3) }, { ...round, filter: named(waterRef.current) });
      add("ws-streams", "line", "streams", { "line-color": WATER, "line-width": width(1) }, { ...round, filter: ["!", ["get", "under"]] });
      add("ws-under", "line", "streams", { "line-color": WATER, "line-width": width(1), "line-dasharray": [1.5, 1.5] }, { filter: ["get", "under"] });
      // Wide invisible line so brooks are easy to tap on a phone.
      add("ws-hit", "line", "streams", { "line-color": "#000000", "line-opacity": 0, "line-width": 16 });
    });

    const waterAt = (point) => {
      const layers = ["ws-hit", "ws-ponds"].filter((l) => m.getLayer(l));
      return layers.length ? m.queryRenderedFeatures(point, { layers }).find((f) => f.properties.name)?.properties.name : null;
    };
    const tip = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 10, className: "ww-ws-tip" });
    m.on("mousemove", (e) => {
      const name = waterAt(e.point);
      m.getCanvas().style.cursor = name ? "pointer" : "crosshair";
      if (name) tip.setLngLat(e.lngLat).setText(name).addTo(m);
      else tip.remove();
    });
    m.on("mouseout", () => tip.remove());
    m.on("click", (e) => {
      const name = waterAt(e.point);
      if (name) cb.current.onWater(name);
      else cb.current.onPick([e.lngLat.lng, e.lngLat.lat]);
    });

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);

  useEffect(() => {
    if (!place) {
      pin.current?.remove();
      pin.current = null;
      return;
    }
    pin.current ||= new mapboxgl.Marker({ color: "#E8630A" });
    pin.current.setLngLat(place.coords).addTo(map.current);
    // A tapped spot is already in view; a searched address may not be.
    if (place.searched) map.current.easeTo({ center: place.coords, duration: 700 });
  }, [place]);

  useEffect(() => {
    const m = map.current;
    for (const l of ["ws-sel-pond", "ws-sel-stream"]) if (m.getLayer(l)) m.setFilter(l, named(water));
    if (!water) return;
    const shapes = [...data.streams.filter((s) => s.name === water).map((s) => s.lines), ...data.ponds.filter((p) => p.name === water).map((p) => p.shape)];
    if (shapes.length) m.fitBounds(boundsOf(shapes), { padding: 60, maxZoom: 15, duration: 900 });
  }, [water, data]);

  const legend = [
    ...BASINS.map((b) => [`Drains to ${b.name}`, { height: 11, background: b.color, opacity: 0.6 }]),
    ["Stream or pond", { height: 4, background: WATER }],
    ["Stream, underground", { borderTop: `3px dashed ${WATER}` }],
    [`${CITY.name} line`, { borderTop: "2px dashed #17191C" }],
  ];
  return (
    <div style={{ position: "relative", height, border: "1px solid #D8D8D2", borderRadius: 10, overflow: "hidden", background: "#E9EBE4" }}>
      <style>{`
        .ww-ws-tip .mapboxgl-popup-content {
          font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
          color: #17191C; padding: 5px 9px; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .ww-ws-tip .mapboxgl-popup-tip { display: none; }
      `}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label={`Map of the watersheds ${CITY.name} drains to`} />
      <div
        style={{
          position: "absolute", left: 10, bottom: 28, background: "rgba(255,255,255,0.94)", borderRadius: 6, padding: "7px 10px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.15)", display: "flex", flexDirection: "column", gap: 3, pointerEvents: "none",
        }}
      >
        {legend.map(([label, swatch]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "#33363B" }}>
            <span style={{ width: 18, borderRadius: 2, flexShrink: 0, ...swatch }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
