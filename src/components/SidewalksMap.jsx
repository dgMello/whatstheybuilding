import { useEffect, useMemo, useRef } from "react";
import mapboxgl, { STYLE, applyBasemapConfig } from "./mapbox.js";
import { CITY } from "../city.config.js";
import { COVERAGE, matchesSidewalkFilter } from "../data/sidewalks.js";
import { SCHOOLS } from "../data/schools.js";
import { PATH_STYLE } from "../data/walkcheck.js";
import { condensed } from "./shared.jsx";

// Every street colored by sidewalk coverage (MassDOT Road Inventory).
// Private/unaccepted ways are dashed. Streets outside the active filter fade
// out. Click a street to select it; the selected street is outlined in black
// and framed. Schools are always marked. In walk mode (`walk` set) taps set
// the walk's start and end, the A/B pins can be dragged, and the route is drawn
// colored by the sidewalk coverage of each stretch.

const COLOR = ["match", ["get", "cov"], ...Object.entries(COVERAGE).flatMap(([k, c]) => [k, c.color]), "#A0A4AA"];
const ZOOM_STOPS = [[12, 0.6], [15, 1.5], [18, 3]];
const WIDTH = (base) => ["interpolate", ["linear"], ["zoom"], ...ZOOM_STOPS.flatMap(([z, k]) => [z, base * k])];
const MUTED = ["any", ["==", ["get", "cov"], "highway"], ["==", ["get", "cov"], "nodata"], ["!", ["get", "shown"]]];

function toGeoJSON(segments, filter) {
  return {
    type: "FeatureCollection",
    features: segments.map((s) => ({
      type: "Feature",
      properties: { id: s.id, street: s.street, cov: s.cov, priv: !!s.priv, shown: matchesSidewalkFilter(s, filter) },
      geometry: { type: "MultiLineString", coordinates: s.lines },
    })),
  };
}

const EMPTY = { type: "FeatureCollection", features: [] };
function walkGeoJSON(walk) {
  if (!walk?.route) return EMPTY;
  return {
    type: "FeatureCollection",
    features: [
      ...(walk.others || []).map((r) => ({ type: "Feature", properties: { alt: true }, geometry: { type: "LineString", coordinates: r.coords } })),
      ...walk.route.analysis.stretches.map((st) => ({
        type: "Feature",
        properties: { alt: false, cov: st.cov },
        geometry: { type: "LineString", coordinates: st.coords },
      })),
    ],
  };
}
const WALK_COLOR = ["match", ["get", "cov"], "path", PATH_STYLE.color, ...Object.entries(COVERAGE).flatMap(([k, c]) => [k, c.color]), "#A0A4AA"];

// A teardrop pin. Mapbox sets the outer element's transform to position it,
// so the turn that makes the teardrop shape goes on an inner element.
function pinElement(letter) {
  const el = document.createElement("div");
  el.className = "ww-walk-pin";
  el.style.cssText = "width:30px;height:34px;cursor:grab";
  const drop = document.createElement("div");
  drop.style.cssText = `width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;
    font:800 14px 'Public Sans',system-ui,sans-serif;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);box-sizing:border-box;
    background:${letter === "A" ? "#17191C" : "#F2B705"};color:${letter === "A" ? "#FFFFFF" : "#17191C"}`;
  const text = document.createElement("span");
  text.style.transform = "rotate(45deg)";
  text.textContent = letter;
  drop.appendChild(text);
  el.appendChild(drop);
  return el;
}

function bounds(segments) {
  const b = new mapboxgl.LngLatBounds();
  segments.forEach((s) => s.lines.forEach((line) => line.forEach((p) => b.extend(p))));
  return b;
}

const lineLayer = (id, priv) => ({
  id,
  type: "line",
  source: "sidewalks",
  slot: "middle",
  filter: ["==", ["get", "priv"], priv],
  layout: {
    "line-cap": priv ? "butt" : "round",
    "line-join": "round",
    // Gaps draw on top where streets meet, so they're never hidden.
    "line-sort-key": ["match", ["get", "cov"], "none", 3, "one", 2, "both", 1, 0],
  },
  paint: {
    "line-color": COLOR,
    "line-width": ["interpolate", ["linear"], ["zoom"], ...ZOOM_STOPS.flatMap(([z, k]) => [z, ["case", MUTED, 2 * k, 3.6 * k]])],
    "line-opacity": ["case", ["!", ["get", "shown"]], 0.18, MUTED, 0.6, 0.95],
    ...(priv ? { "line-dasharray": [1.6, 1] } : {}),
  },
});

export default function SidewalksMap({ segments, filter, selectedStreet, onSelect, height, walk, picking, onPick, onMovePlace, onSchool }) {
  const el = useRef(null);
  const map = useRef(null);
  const cb = useRef({});
  cb.current = { onSelect, onPick, onMovePlace, onSchool, walkMode: !!walk };
  const pins = useRef({});
  const walkData = useMemo(() => walkGeoJSON(walk), [walk?.route, walk?.others]);
  const walkDataRef = useRef(walkData);
  walkDataRef.current = walkData;
  const data = useMemo(() => toGeoJSON(segments, filter), [segments, filter]);
  const HAS_TRAILS = useMemo(() => segments.some((s) => s.cov === "trail"), [segments]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const selRef = useRef(selectedStreet);
  selRef.current = selectedStreet;

  useEffect(() => {
    const m = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      center: [CITY.center[1], CITY.center[0]],
      zoom: CITY.zoom,
      pitch: 0,
      customAttribution: "Sidewalk data: MassDOT Road Inventory",
    });
    map.current = m;
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    m.addControl(
      new mapboxgl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, showUserHeading: false }),
      "top-right"
    );

    m.on("style.load", () => {
      applyBasemapConfig(m);
      m.addSource("sidewalks", { type: "geojson", data: dataRef.current });
      m.addLayer({
        id: "sw-selected",
        type: "line",
        source: "sidewalks",
        slot: "middle",
        filter: ["==", ["get", "street"], selRef.current || ""],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#17191C", "line-width": WIDTH(8), "line-opacity": 0.9 },
      });
      m.addLayer(lineLayer("sw-public", false));
      m.addLayer(lineLayer("sw-private", true));
      m.addSource("walk", { type: "geojson", data: walkDataRef.current });
      m.addLayer({
        id: "walk-alt",
        type: "line",
        source: "walk",
        slot: "middle",
        filter: ["get", "alt"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#6B6F76", "line-width": WIDTH(3), "line-opacity": 0.55, "line-dasharray": [1, 1.5] },
      });
      m.addLayer({
        id: "walk-casing",
        type: "line",
        source: "walk",
        slot: "middle",
        filter: ["!", ["get", "alt"]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#FFFFFF", "line-width": WIDTH(8) },
      });
      m.addLayer({
        id: "walk-line",
        type: "line",
        source: "walk",
        slot: "middle",
        filter: ["!", ["get", "alt"]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": WALK_COLOR, "line-width": WIDTH(5) },
      });
      // Wide invisible line so streets are easy to tap on a phone.
      m.addLayer({
        id: "sw-hit",
        type: "line",
        source: "sidewalks",
        slot: "middle",
        paint: { "line-color": "#000000", "line-opacity": 0, "line-width": 18 },
      });
    });

    const tip = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 10, className: "ww-sw-tip" });
    m.on("mousemove", "sw-hit", (e) => {
      if (!cb.current.walkMode) m.getCanvas().style.cursor = "pointer";
      const p = e.features[0].properties;
      tip.setLngLat(e.lngLat).setText(`${p.street} — ${COVERAGE[p.cov]?.label || "No data"}${p.priv ? " (private way)" : ""}`).addTo(m);
    });
    m.on("mouseleave", "sw-hit", () => {
      if (!cb.current.walkMode) m.getCanvas().style.cursor = "";
      tip.remove();
    });
    m.on("click", (e) => {
      // Clicks on school markers and pins are handled by those markers.
      if (e.originalEvent?.target?.closest?.(".ww-school, .ww-walk-pin")) return;
      if (cb.current.walkMode) return cb.current.onPick?.([e.lngLat.lng, e.lngLat.lat]);
      const f = m.getLayer("sw-hit") && m.queryRenderedFeatures(e.point, { layers: ["sw-hit"] })[0];
      cb.current.onSelect(f ? f.properties.street : null);
    });

    for (const s of SCHOOLS) {
      const div = document.createElement("button");
      div.className = "ww-school";
      div.type = "button";
      div.title = `${s.name} (${s.grades})`;
      div.setAttribute("aria-label", `${s.name}: check a walk to this school`);
      div.innerHTML = `<span aria-hidden="true">🏫</span><span class="ww-school-name"></span>`;
      div.querySelector(".ww-school-name").textContent = s.name.replace(/ (Elementary|Middle School|School|Memorial High School)$/, (m) => (m.includes("High") ? " High" : ""));
      div.addEventListener("click", (ev) => {
        ev.stopPropagation();
        cb.current.onSchool?.(s);
      });
      new mapboxgl.Marker({ element: div, anchor: "center" }).setLngLat([s.coords[1], s.coords[0]]).addTo(m);
    }

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);

  useEffect(() => {
    map.current.getSource("sidewalks")?.setData(data);
  }, [data]);

  // Walk: route, A/B pins, crosshair while picking.
  useEffect(() => {
    const m = map.current;
    m.getSource("walk")?.setData(walkData);
    const route = walk?.route;
    if (route) {
      const b = new mapboxgl.LngLatBounds();
      route.coords.forEach((c) => b.extend(c));
      m.fitBounds(b, { padding: 70, maxZoom: 17, duration: 900 });
    }
  }, [walkData]);

  useEffect(() => {
    const m = map.current;
    for (const [which, letter] of [["from", "A"], ["to", "B"]]) {
      const place = walk?.[which];
      let pin = pins.current[which];
      if (!place) {
        pin?.remove();
        delete pins.current[which];
        continue;
      }
      if (!pin) {
        pin = new mapboxgl.Marker({ element: pinElement(letter), anchor: "bottom", draggable: true });
        pin.on("dragend", () => {
          const ll = pin.getLngLat();
          cb.current.onMovePlace?.(which, [ll.lng, ll.lat]);
        });
        pins.current[which] = pin;
      }
      pin.setLngLat(place.coords).addTo(m);
    }
    // With one place set and no route yet, show it.
    if (walk && !walk.route && (walk.from || walk.to) && !(walk.from && walk.to)) {
      m.easeTo({ center: (walk.from || walk.to).coords, zoom: Math.max(m.getZoom(), 14.5), duration: 700 });
    }
  }, [walk?.from, walk?.to]);

  useEffect(() => {
    map.current.getCanvas().style.cursor = picking ? "crosshair" : "";
  }, [picking]);

  useEffect(() => {
    const m = map.current;
    if (m.getLayer("sw-selected")) m.setFilter("sw-selected", ["==", ["get", "street"], selectedStreet || ""]);
    const shown = selectedStreet ? segments.filter((s) => s.street === selectedStreet) : [];
    if (shown.length) m.fitBounds(bounds(shown), { padding: 70, maxZoom: 16.5, duration: 1000 });
  }, [selectedStreet, segments]);

  return (
    <div
      style={{
        position: "relative",
        height,
        border: "1px solid #D8D8D2",
        borderRadius: 10,
        overflow: "hidden",
        background: "#E9EBE4",
      }}
    >
      <style>{`
        .ww-sw-tip .mapboxgl-popup-content {
          font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
          color: #17191C; padding: 5px 9px; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .ww-sw-tip .mapboxgl-popup-tip { display: none; }
        .ww-school {
          display: flex; align-items: center; gap: 4px; padding: 2px 7px 2px 4px; border-radius: 999px;
          background: #FFFFFF; border: 1.5px solid #2B5D8C; box-shadow: 0 1px 4px rgba(0,0,0,0.25);
          font: 700 11.5px 'Public Sans', system-ui, sans-serif; color: #17324D; cursor: pointer; white-space: nowrap;
        }
        .ww-school:hover { background: #EAF1F8; }
        .ww-school span:first-child { font-size: 14px; }
      `}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label={`Map of ${CITY.name} streets by sidewalk coverage`} />

      <div
        style={{
          position: "absolute",
          left: 10,
          bottom: 28,
          background: "rgba(255,255,255,0.94)",
          borderRadius: 6,
          padding: "7px 10px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          gap: 3,
        }}
      >
        {[
          ...["both", "one", "none"].map((k) => [COVERAGE[k].label, COVERAGE[k].color, false]),
          ["No data / highway", COVERAGE.nodata.color, false],
          ...(HAS_TRAILS ? [[COVERAGE.trail.label, COVERAGE.trail.color, false]] : []),
          ...(walk ? [[PATH_STYLE.label, PATH_STYLE.color, false]] : []),
          ["Private way", "#4A4E54", true],
        ].map(([label, color, dashed]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span
              style={{
                width: 18,
                height: 4,
                borderRadius: 2,
                background: dashed ? `repeating-linear-gradient(90deg, ${color} 0 5px, transparent 5px 8px)` : color,
              }}
            />
            <span style={{ ...condensed, fontSize: 13, fontWeight: 600, letterSpacing: "0.04em", color: "#33363B" }}>
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
