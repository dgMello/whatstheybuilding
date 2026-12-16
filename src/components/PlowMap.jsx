import { useEffect, useMemo, useRef } from "react";
import mapboxgl, { STYLE, applyBasemapConfig } from "./mapbox.js";
import { WOBURN_CENTER, WOBURN_ZOOM } from "../data/projects.js";
import { NO_REPORT_COLOR, PLOW_STATUSES } from "../data/plow.js";
import { condensed } from "./shared.jsx";

// Street lines colored by their latest plow report, one feature per section
// (long streets are split into blocks; short streets are one section). Sections
// with no report in the last 24 hours stay faint gray. Click one to select it.
// `focusStreet` highlights and frames every section of one street, while the
// resident picks which block they can see.

const COLOR_BY_STATUS = [
  "match",
  ["get", "status"],
  ...Object.entries(PLOW_STATUSES).flatMap(([k, s]) => [k, s.color]),
  NO_REPORT_COLOR,
];
const ZOOM_STOPS = [[12, 0.5], [15, 1.4], [18, 3]];
const WIDTH = (base) => ["interpolate", ["linear"], ["zoom"], ...ZOOM_STOPS.flatMap(([z, k]) => [z, base * k])];
// Mapbox only allows ["zoom"] at the top of an expression, so the reported /
// unreported width choice goes inside each zoom stop.
const NO_REPORT = ["==", ["get", "status"], "none"];
const STATUS_WIDTH = [
  "interpolate", ["linear"], ["zoom"],
  ...ZOOM_STOPS.flatMap(([z, k]) => [z, ["case", NO_REPORT, 2.2 * k, 4 * k]]),
];

function toGeoJSON(sections, reports) {
  return {
    type: "FeatureCollection",
    features: sections.map((s) => ({
      type: "Feature",
      properties: { id: s.id, street: s.street, name: s.name, label: s.label, status: reports[s.id]?.status || "none" },
      geometry: { type: "MultiLineString", coordinates: s.lines },
    })),
  };
}

function bounds(sections) {
  const b = new mapboxgl.LngLatBounds();
  sections.forEach((s) => s.lines.forEach((line) => line.forEach((p) => b.extend(p))));
  return b;
}

// Selected section, or every section of the street being picked from.
const highlightFilter = (selected, focusStreet) =>
  selected ? ["==", ["get", "id"], selected] : ["==", ["get", "street"], focusStreet || ""];

export default function PlowMap({ sections, reports, selected, focusStreet, onSelect, height }) {
  const el = useRef(null);
  const map = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const data = useMemo(() => toGeoJSON(sections, reports), [sections, reports]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const filterRef = useRef(null);
  filterRef.current = highlightFilter(selected, focusStreet);

  useEffect(() => {
    const m = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      center: [WOBURN_CENTER[1], WOBURN_CENTER[0]],
      zoom: WOBURN_ZOOM,
      pitch: 0,
      customAttribution: "Street list © OpenStreetMap contributors",
    });
    map.current = m;
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    m.addControl(
      new mapboxgl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, showUserHeading: false }),
      "top-right"
    );

    m.on("style.load", () => {
      applyBasemapConfig(m);
      m.addSource("plow", { type: "geojson", data: dataRef.current });
      // "middle" slot: above the basemap roads, under street-name labels.
      m.addLayer({
        id: "plow-selected",
        type: "line",
        source: "plow",
        slot: "middle",
        filter: filterRef.current,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#17191C", "line-width": WIDTH(7), "line-opacity": 0.9 },
      });
      m.addLayer({
        id: "plow-lines",
        type: "line",
        source: "plow",
        slot: "middle",
        layout: {
          "line-cap": "round",
          "line-join": "round",
          // Reported streets draw on top of unreported ones where they meet.
          "line-sort-key": ["case", ["==", ["get", "status"], "none"], 0, 1],
        },
        paint: {
          "line-color": COLOR_BY_STATUS,
          "line-width": STATUS_WIDTH,
          "line-opacity": ["case", ["==", ["get", "status"], "none"], 0.55, 0.95],
        },
      });
      // Wide invisible line so streets are easy to tap on a phone.
      m.addLayer({
        id: "plow-hit",
        type: "line",
        source: "plow",
        slot: "middle",
        paint: { "line-color": "#000000", "line-opacity": 0, "line-width": 18 },
      });
    });

    const label = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 10, className: "ww-plow-tip" });
    m.on("mousemove", "plow-hit", (e) => {
      m.getCanvas().style.cursor = "pointer";
      const f = e.features[0];
      const s = PLOW_STATUSES[f.properties.status];
      label
        .setLngLat(e.lngLat)
        .setText(`${f.properties.name}${f.properties.label ? ` (${f.properties.label})` : ""} — ${s ? s.label : "No reports"}`)
        .addTo(m);
    });
    m.on("mouseleave", "plow-hit", () => {
      m.getCanvas().style.cursor = "";
      label.remove();
    });
    m.on("click", (e) => {
      const f = m.getLayer("plow-hit") && m.queryRenderedFeatures(e.point, { layers: ["plow-hit"] })[0];
      onSelectRef.current(f ? f.properties.id : null);
    });

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);

  // New reports → recolor.
  useEffect(() => {
    map.current.getSource("plow")?.setData(data);
  }, [data]);

  // Highlight and frame the selected section, or the street being picked from.
  useEffect(() => {
    const m = map.current;
    if (m.getLayer("plow-selected")) m.setFilter("plow-selected", highlightFilter(selected, focusStreet));
    const shown = selected
      ? sections.filter((x) => x.id === selected)
      : focusStreet
        ? sections.filter((x) => x.street === focusStreet)
        : [];
    if (shown.length) m.fitBounds(bounds(shown), { padding: 70, maxZoom: 16.5, duration: 1000 });
  }, [selected, focusStreet, sections]);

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
        .ww-plow-tip .mapboxgl-popup-content {
          font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
          color: #17191C; padding: 5px 9px; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .ww-plow-tip .mapboxgl-popup-tip { display: none; }
      `}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label="Map of Woburn streets by plow status" />

      {sections.length === 0 && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            right: 60,
            background: "#FFF4D6",
            border: "1px solid #F2B705",
            borderRadius: 6,
            padding: "8px 10px",
            fontSize: 12.5,
            color: "#4A4E54",
          }}
        >
          Street data hasn't been generated yet. Run <code>npm run streets</code> and reload.
        </div>
      )}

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
        {[...Object.values(PLOW_STATUSES).map((s) => [s.label, s.color]), ["No reports", NO_REPORT_COLOR]].map(
          ([label, color]) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 18, height: 4, borderRadius: 2, background: color }} />
              <span style={{ ...condensed, fontSize: 13, fontWeight: 600, letterSpacing: "0.04em", color: "#33363B" }}>
                {label}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
