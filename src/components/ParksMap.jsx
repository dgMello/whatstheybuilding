import { useEffect, useMemo, useRef } from "react";
import mapboxgl, { STYLE, applyBasemapConfig } from "./mapbox.js";
import { WOBURN_CENTER, WOBURN_ZOOM } from "../data/projects.js";
import { PARK_TYPES } from "../data/parks.js";
import OUTLINE_DATA from "../data/park-outlines.json";
import { condensed } from "./shared.jsx";
import { EDIT_MODE, EditPanel, coordsLine, round5, usePinEdits } from "./pinEdit.jsx";

// Every park as a dot colored by type, plus a faint shaded outline: its real
// shape from OpenStreetMap (park-outlines.json, built by `npm run parks`) when
// there is one, otherwise its hand-drawn bbox rectangle, turned `angle` degrees
// clockwise around its center (shown only for larger parks, since it's
// approximate). Click either to select the park.
//
// Pin edit mode (see pinEdit.jsx) swaps the dot layer for draggable DOM markers.
// Selecting a park without an OSM shape there also shows corner handles on its
// box to resize it and a round handle above it to rotate it, or an "Add outline"
// button if it has none. OSM shapes aren't edited here: the map links to the
// shape on openstreetmap.org instead. Pin moves and outline edits are stored separately; the panel lists both
// as lines to paste into src/data/parks.js. Moving a pin doesn't move the outline.
const EDIT_KEY = "ww-park-pin-edits";
const BOX_KEY = "ww-park-box-edits";

const COLOR_BY_TYPE = [
  "match",
  ["get", "type"],
  ...Object.entries(PARK_TYPES).flatMap(([k, t]) => [k, t.color]),
  "#2F8F4E",
];
// Only shade a bbox when it's big enough to read as an area (as in the source data).
const MIN_AREA_SPAN = 0.0008;

const OUTLINES = OUTLINE_DATA.outlines;
const osmUrl = (p) => `https://www.openstreetmap.org/${[].concat(p.osm)[0]}`;

// --- Outline geometry --------------------------------------------------------
// An outline is { bbox: [south, north, west, east], angle }: the bbox rectangle
// turned `angle` degrees clockwise around its center. Rotation math runs in a
// local flat frame (x east, y north, both in degrees of latitude) so a turned
// box keeps its shape instead of skewing.
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

// The outline as center + half-width/half-height in the local frame.
function toShape({ bbox: [s, n, w, e], angle }) {
  const c = [(s + n) / 2, (w + e) / 2];
  const k = Math.cos(rad(c[0]));
  return { c, k, hw: ((e - w) / 2) * k, hh: (n - s) / 2, angle };
}

function fromShape({ c, k, hw, hh, angle }) {
  return {
    bbox: [round5(c[0] - hh), round5(c[0] + hh), round5(c[1] - hw / k), round5(c[1] + hw / k)],
    angle: Math.round(((angle % 360) + 360) % 360),
  };
}

const rotate = ([x, y], a) => [x * Math.cos(rad(a)) + y * Math.sin(rad(a)), -x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
const toLngLat = (sh, xy) => {
  const [x, y] = rotate(xy, sh.angle);
  return [sh.c[1] + x / sh.k, sh.c[0] + y];
};
const toXY = (sh, [lng, lat]) => [(lng - sh.c[1]) * sh.k, lat - sh.c[0]];

// Corner handles in the unrotated frame: SW, SE, NE, NW.
const CORNER_SIGNS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const corners = (sh) => CORNER_SIGNS.map(([sx, sy]) => toLngLat(sh, [sx * sh.hw, sy * sh.hh]));
// Rotate handle: a little way out from the middle of the (turned) top edge.
const rotateHandle = (sh) => toLngLat(sh, [0, sh.hh + Math.max(sh.hh * 0.25, 0.00025)]);

function outlineOf(p, boxes) {
  const edit = boxes[p.id];
  // Older saved edits were plain [s, n, w, e] arrays.
  if (Array.isArray(edit)) return { bbox: edit, angle: p.angle || 0 };
  if (edit) return edit;
  return p.bbox ? { bbox: p.bbox, angle: p.angle || 0 } : null;
}

// In edit mode every outline shows, so small ones can be edited too.
const showArea = (o) => o && (EDIT_MODE || o.bbox[1] - o.bbox[0] > MIN_AREA_SPAN);

const bboxLine = (b) => `bbox: [${b.join(", ")}], // [south, north, west, east], before rotating`;
const angleLine = (a) => `angle: ${a}, // degrees clockwise`;

function toGeoJSON(parks, edits, boxes) {
  const points = [];
  const areas = [];
  parks.forEach((p) => {
    const properties = { id: p.id, name: p.name, type: p.type };
    const [lat, lng] = edits[p.id] || p.coords;
    points.push({ type: "Feature", properties, geometry: { type: "Point", coordinates: [lng, lat] } });
    const outline = outlineOf(p, boxes);
    if (OUTLINES[p.id]) {
      areas.push({ type: "Feature", properties, geometry: { type: "MultiPolygon", coordinates: OUTLINES[p.id] } });
    } else if (showArea(outline)) {
      const ring = corners(toShape(outline));
      areas.push({ type: "Feature", properties, geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] } });
    }
  });
  return {
    points: { type: "FeatureCollection", features: points },
    areas: { type: "FeatureCollection", features: areas },
  };
}

function markerElement(p, sel, moved, onClick) {
  const el = document.createElement("div");
  el.title = p.name;
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", p.name);
  Object.assign(el.style, {
    width: "18px",
    height: "18px",
    borderRadius: "50%",
    background: PARK_TYPES[p.type].color,
    border: "2px solid #FFFFFF",
    boxShadow: sel ? "0 0 0 4px #17191C" : "0 1px 4px rgba(0,0,0,0.35)",
    outline: moved ? "2px dashed #17191C" : "none",
    outlineOffset: "3px",
    cursor: "grab",
    zIndex: sel ? "2" : "",
  });
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    // The click that ends a drag shouldn't also select the park.
    if (el.dataset.dragged) {
      delete el.dataset.dragged;
      return;
    }
    onClick();
  });
  return el;
}

function handleElement(kind) {
  const el = document.createElement("div");
  const rot = kind === "rotate";
  Object.assign(el.style, {
    width: rot ? "18px" : "14px",
    height: rot ? "18px" : "14px",
    background: rot ? "#E8630A" : "#FFFFFF",
    border: rot ? "2.5px solid #FFFFFF" : "2.5px solid #17191C",
    borderRadius: rot ? "50%" : "3px",
    cursor: rot ? "grab" : "move",
    boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
    color: "#FFFFFF",
    fontSize: "11px",
    lineHeight: "13px",
    textAlign: "center",
    fontWeight: "700",
  });
  if (rot) el.textContent = "↻";
  el.title = rot ? "Drag to rotate the outline" : "Drag to resize the outline";
  el.addEventListener("click", (e) => e.stopPropagation());
  return el;
}

const editBtn = {
  position: "absolute",
  top: 10,
  left: 10,
  zIndex: 3,
  padding: "7px 12px",
  fontFamily: "inherit",
  fontSize: 12.5,
  fontWeight: 700,
  border: "none",
  borderRadius: 6,
  background: "#17191C",
  color: "#F2B705",
  boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
  cursor: "pointer",
};

// Lines to paste for an edited outline. `angle` is included whenever it's
// non-zero or the park already had one, so pasting can also reset it to 0.
function outlineLines(p, boxes) {
  if (!boxes[p.id] || OUTLINES[p.id]) return [];
  const o = outlineOf(p, boxes);
  return [bboxLine(o.bbox), (o.angle || p.angle) && angleLine(o.angle)];
}

const LEGEND = [
  ["Park or field", PARK_TYPES.park.color],
  [PARK_TYPES.green.label, PARK_TYPES.green.color],
  [PARK_TYPES.conservation.label, PARK_TYPES.conservation.color],
  ["New park", PARK_TYPES.coming.color],
];

export default function ParksMap({ parks, allParks, selected, onSelect, height }) {
  const el = useRef(null);
  const map = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const markers = useRef([]);
  const handles = useRef([]);
  const [edits, editsRef, updateEdits] = usePinEdits(EDIT_KEY);
  const [boxes, boxesRef, updateBoxes] = usePinEdits(BOX_KEY);
  const parksRef = useRef(parks);
  parksRef.current = parks;
  const data = useMemo(() => toGeoJSON(parks, edits, boxes), [parks, edits, boxes]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => {
    const m = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      center: [WOBURN_CENTER[1], WOBURN_CENTER[0]],
      zoom: WOBURN_ZOOM,
      pitch: 0,
      customAttribution: "Park locations © OpenStreetMap contributors",
    });
    map.current = m;
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    m.addControl(
      new mapboxgl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, showUserHeading: false }),
      "top-right"
    );

    m.on("style.load", () => {
      applyBasemapConfig(m);
      m.addSource("park-areas", { type: "geojson", data: dataRef.current.areas });
      m.addSource("parks", { type: "geojson", data: dataRef.current.points });
      // Areas sit in the "middle" slot, under street-name labels.
      m.addLayer({
        id: "park-area-fill",
        type: "fill",
        source: "park-areas",
        slot: "middle",
        paint: { "fill-color": COLOR_BY_TYPE, "fill-opacity": 0.18 },
      });
      m.addLayer({
        id: "park-area-line",
        type: "line",
        source: "park-areas",
        slot: "middle",
        paint: { "line-color": COLOR_BY_TYPE, "line-width": 1.5, "line-opacity": 0.6 },
      });
      if (EDIT_MODE) return; // draggable markers stand in for the dot layers
      m.addLayer({
        id: "park-selected",
        type: "circle",
        source: "parks",
        filter: ["==", ["get", "id"], selectedRef.current || ""],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 9, 16, 15],
          "circle-color": "#17191C",
          "circle-opacity": 0.9,
        },
      });
      m.addLayer({
        id: "park-dots",
        type: "circle",
        source: "parks",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 5, 16, 10],
          "circle-color": COLOR_BY_TYPE,
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2,
        },
      });
    });

    const label = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "ww-park-tip" });
    const HOVER_LAYERS = EDIT_MODE ? ["park-area-fill"] : ["park-dots", "park-area-fill"];
    HOVER_LAYERS.forEach((layer) => {
      m.on("mousemove", layer, (e) => {
        m.getCanvas().style.cursor = "pointer";
        label.setLngLat(e.lngLat).setText(e.features[0].properties.name).addTo(m);
      });
      m.on("mouseleave", layer, () => {
        m.getCanvas().style.cursor = "";
        label.remove();
      });
    });
    m.on("click", (e) => {
      // Dots win over areas, so a small park inside a big one stays clickable.
      const layers = ["park-dots", "park-area-fill"].filter((l) => m.getLayer(l));
      if (layers.length === 0) return;
      const [f] = layers.flatMap((l) => m.queryRenderedFeatures(e.point, { layers: [l] }));
      onSelectRef.current(f ? f.properties.id : null);
    });

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);

  // Filter changed → redraw.
  useEffect(() => {
    map.current.getSource("parks")?.setData(data.points);
    map.current.getSource("park-areas")?.setData(data.areas);
  }, [data]);

  // Edit mode: one draggable marker per shown park, redrawn on any change.
  useEffect(() => {
    if (!EDIT_MODE) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = parks.map((p) => {
      const [lat, lng] = edits[p.id] || p.coords;
      const el = markerElement(p, p.id === selected, !!edits[p.id], () => onSelectRef.current(p.id));
      const mk = new mapboxgl.Marker({ element: el, draggable: true, clickTolerance: 4 }).setLngLat([lng, lat]).addTo(map.current);
      mk.on("dragstart", () => {
        el.dataset.dragged = "1";
      });
      mk.on("dragend", () => {
        const ll = mk.getLngLat();
        updateEdits({ ...editsRef.current, [p.id]: [round5(ll.lat), round5(ll.lng)] });
      });
      return mk;
    });
  }, [parks, selected, edits]);

  // Edit mode: on the selected park's outline, four corner handles (resize,
  // keeping the opposite corner fixed and the angle as is) and a rotate handle.
  // Dragging redraws the outline live; it's saved on release.
  const selectedPark = selected ? allParks.find((x) => x.id === selected) : null;
  const selectedOsm = !!(selectedPark && OUTLINES[selectedPark.id]);
  const selectedOutline = selectedPark && !selectedOsm ? outlineOf(selectedPark, boxes) : null;
  useEffect(() => {
    handles.current.forEach((h) => h.remove());
    handles.current = [];
    if (!EDIT_MODE || !selectedOutline) return;
    const m = map.current;
    const id = selectedPark.id;
    let sh = toShape(selectedOutline);
    const positions = () => [...corners(sh), rotateHandle(sh)];
    const place = () => positions().forEach((ll, i) => handles.current[i].setLngLat(ll));
    const redraw = () => {
      place();
      const live = { ...boxesRef.current, [id]: fromShape(sh) };
      m.getSource("park-areas")?.setData(toGeoJSON(parksRef.current, editsRef.current, live).areas);
    };
    const save = () => updateBoxes({ ...boxesRef.current, [id]: fromShape(sh) });

    handles.current = positions().map((ll, i) => {
      const isRotate = i === 4;
      const h = new mapboxgl.Marker({ element: handleElement(isRotate ? "rotate" : "corner"), draggable: true, clickTolerance: 4 })
        .setLngLat(ll)
        .addTo(m);
      let fixed = null; // the opposite corner, pinned while resizing
      h.on("dragstart", () => {
        fixed = isRotate ? null : corners(sh)[(i + 2) % 4];
      });
      h.on("drag", () => {
        const { lng, lat } = h.getLngLat();
        if (isRotate) {
          const [x, y] = toXY(sh, [lng, lat]);
          sh = { ...sh, angle: deg(Math.atan2(x, y)) };
        } else {
          // New center is halfway between the pinned corner and the pointer;
          // the size comes from that diagonal measured in the box's own frame.
          const c = [(fixed[1] + lat) / 2, (fixed[0] + lng) / 2];
          const next = { ...sh, c, k: Math.cos(rad(c[0])) };
          const [dx, dy] = rotate(toXY(next, [lng, lat]), -sh.angle);
          sh = { ...next, hw: Math.abs(dx), hh: Math.abs(dy) };
        }
        redraw();
      });
      h.on("dragend", save);
      return h;
    });
  }, [selectedPark, selectedOutline]);

  const addOutline = () => {
    const [lat, lng] = edits[selectedPark.id] || selectedPark.coords;
    // About 130 m on each side, centered on the pin, to drag into shape.
    updateBoxes({
      ...boxes,
      [selectedPark.id]: { bbox: [lat - 0.0006, lat + 0.0006, lng - 0.0008, lng + 0.0008].map(round5), angle: 0 },
    });
  };

  // Highlight and frame the selected park.
  useEffect(() => {
    const m = map.current;
    if (m.getLayer("park-selected")) m.setFilter("park-selected", ["==", ["get", "id"], selected || ""]);
    const p = selected && allParks.find((x) => x.id === selected);
    if (!p) return;
    const outline = outlineOf(p, boxesRef.current);
    if (OUTLINES[p.id] || showArea(outline)) {
      const b = new mapboxgl.LngLatBounds();
      if (OUTLINES[p.id]) OUTLINES[p.id].forEach(([outer]) => outer.forEach((ll) => b.extend(ll)));
      else corners(toShape(outline)).forEach((ll) => b.extend(ll));
      m.fitBounds(b, { padding: 60, maxZoom: 17, duration: 1000 });
    } else {
      const [lat, lng] = editsRef.current[p.id] || p.coords;
      m.flyTo({ center: [lng, lat], zoom: Math.max(m.getZoom(), 15.5), duration: 1000 });
    }
  }, [selected, allParks]);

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
        .ww-park-tip .mapboxgl-popup-content {
          font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
          color: #17191C; padding: 5px 9px; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .ww-park-tip .mapboxgl-popup-tip { display: none; }
      `}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label="Map of Woburn parks" />

      {EDIT_MODE && selectedPark && !selectedOsm && !selectedOutline && (
        <button onClick={addOutline} style={editBtn}>
          ＋ Add outline for {selectedPark.name}
        </button>
      )}
      {EDIT_MODE && selectedOsm && (
        <div style={{ ...editBtn, cursor: "default", maxWidth: "calc(100% - 70px)", fontWeight: 500, lineHeight: 1.4 }}>
          Outline from OpenStreetMap. To fix it,{" "}
          <a href={osmUrl(selectedPark)} target="_blank" rel="noopener noreferrer" style={{ color: "#F2B705", fontWeight: 700 }}>
            edit the shape there
          </a>
          , then run <code>npm run parks</code>.
        </div>
      )}

      {EDIT_MODE ? (
        <EditPanel
          moved={allParks
            .filter((p) => edits[p.id] || boxes[p.id])
            .map((p) => ({
              label: `${p.name} (id "${p.id}")`,
              lines: [edits[p.id] && coordsLine(edits[p.id]), ...outlineLines(p, boxes)].filter(Boolean),
            }))}
          onReset={() => {
            updateEdits({});
            updateBoxes({});
          }}
          file="src/data/parks.js"
          noun="park"
          hint="Parks without an OpenStreetMap shape use a box: select one to drag its corners, or the orange ↻ handle to rotate it. Moving a pin doesn't move its outline."
        />
      ) : (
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
          {LEGEND.map(([text, color]) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 11, height: 11, borderRadius: "50%", background: color, border: "1.5px solid #FFFFFF", boxShadow: "0 0 0 1px rgba(0,0,0,0.15)" }} />
              <span style={{ ...condensed, fontSize: 13, fontWeight: 600, letterSpacing: "0.04em", color: "#33363B" }}>{text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
