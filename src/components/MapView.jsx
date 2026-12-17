import { useEffect, useRef, useState } from "react";
import mapboxgl, { STYLE, applyBasemapConfig } from "./mapbox.js";
import { PHASES, PHASE_COLORS, PROJECTS } from "../data/projects.js";
import { CITY } from "../city.config.js";
import ProjectCard from "./ProjectCard.jsx";
import { EDIT_MODE, EditPanel, coordsLine, round5, usePinEdits } from "./pinEdit.jsx";

// Projects are stored as [lat, lng]; Mapbox wants [lng, lat].
const lngLat = ([lat, lng]) => [lng, lat];

// Pin edit mode (see pinEdit.jsx): moved project pins, kept in localStorage.
const EDIT_KEY = "ww-pin-edits";

// Projects with `areaRadius` (meters) have no published exact location: the map
// shades a circle of that radius around the pin to show the general area.
function areaFeatures(projects, pos) {
  return {
    type: "FeatureCollection",
    features: projects
      .filter((p) => p.areaRadius)
      .map((p) => {
        const [lat, lng] = pos(p);
        const dLat = p.areaRadius / 111320;
        const dLng = dLat / Math.cos((lat * Math.PI) / 180);
        const ring = Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * 2 * Math.PI;
          return [lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)];
        });
        return {
          type: "Feature",
          properties: { color: PHASE_COLORS[p.phase] },
          geometry: { type: "Polygon", coordinates: [ring] },
        };
      }),
  };
}

const PIN_CSS = `
  .ww-icon { width: 24px; height: 24px; cursor: pointer; } /* Mapbox positions it absolutely */
  .ww-pin {
    position: absolute; inset: 0; margin: auto;
    width: 18px; height: 18px; border: 2.5px solid #FFFFFF; border-radius: 3px;
    transform: rotate(45deg); box-shadow: 0 1px 4px rgba(0,0,0,0.35);
    transition: transform 0.15s ease;
  }
  .ww-icon:hover .ww-pin { transform: rotate(45deg) scale(1.2); }
  .ww-icon.sel .ww-pin { width: 24px; height: 24px; }
  .ww-pulse {
    position: absolute; inset: 0; margin: auto; width: 18px; height: 18px; border-radius: 50%;
    pointer-events: none;
    animation: ww-pulse 2s ease-out infinite;
  }
  @keyframes ww-pulse {
    from { transform: scale(0.8); opacity: 0.6; }
    to { transform: scale(2.6); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .ww-pulse { animation: none; opacity: 0; } }
  .ww-label {
    display: none; position: absolute; bottom: 30px; left: 50%; transform: translateX(-50%);
    white-space: nowrap; pointer-events: none;
    font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
    color: #17191C; background: #FFFFFF; border-radius: 4px; padding: 4px 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  }
  .ww-icon:hover .ww-label, .ww-icon.sel .ww-label { display: block; }
  .ww-icon.edit { cursor: grab; }
  .ww-icon.edit:active { cursor: grabbing; }
  .ww-icon.moved .ww-pin { outline: 2px dashed #17191C; outline-offset: 3px; }
`;

function pinElement(p, sel, moved, onClick) {
  const c = PHASE_COLORS[p.phase];
  const el = document.createElement("div");
  el.className = `ww-icon${sel ? " sel" : ""}${EDIT_MODE ? " edit" : ""}${moved ? " moved" : ""}`;
  el.title = p.name;
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("aria-label", `${p.name} — ${PHASES[p.phase]}`);
  const halo = sel ? `, 0 0 0 7px ${c}55` : "";
  // Projects under construction get a pulsing ring so active work stands out.
  const pulse = p.phase === 2 ? `<div class="ww-pulse" style="background:${c}"></div>` : "";
  el.innerHTML = `${pulse}<div class="ww-pin" style="background:${c};box-shadow:0 1px 4px rgba(0,0,0,0.35)${halo}"></div><div class="ww-label"></div>`;
  el.querySelector(".ww-label").textContent = p.name;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    // The click that ends a drag shouldn't also select/deselect the pin.
    if (el.dataset.dragged) {
      delete el.dataset.dragged;
      return;
    }
    onClick();
  });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  });
  return el;
}

export default function MapView({ projects, citywide, selected, onSelect, height }) {
  const el = useRef(null);
  const map = useRef(null);
  const markers = useRef([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [edits, editsRef, updateEdits] = usePinEdits(EDIT_KEY);
  const pos = (p) => editsRef.current[p.id] || p.coords;
  const projectsRef = useRef(projects);
  projectsRef.current = projects;

  // Full-screen map: fills the window (CSS), and also enters true browser full
  // screen where the Fullscreen API is supported (not on iPhone Safari).
  const wrap = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const toggleExpanded = () => {
    if (!expanded) {
      setExpanded(true);
      wrap.current.requestFullscreen?.().catch(() => {});
    } else {
      setExpanded(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  };
  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setExpanded(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // Esc in true full screen exits it without a keydown reaching the page.
    const onFsChange = () => !document.fullscreenElement && setExpanded(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, [expanded]);
  const current = expanded ? [...projects, ...citywide].find((p) => p.id === selected) : null;

  useEffect(() => {
    map.current = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      center: lngLat(CITY.center),
      zoom: CITY.zoom,
    });
    map.current.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");
    map.current.on("style.load", () => {
      map.current.addSource("ww-areas", { type: "geojson", data: areaFeatures(projectsRef.current, pos) });
      map.current.addLayer({
        id: "ww-areas-fill",
        type: "fill",
        source: "ww-areas",
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.14 },
      });
      map.current.addLayer({
        id: "ww-areas-line",
        type: "line",
        source: "ww-areas",
        paint: { "line-color": ["get", "color"], "line-width": 2, "line-opacity": 0.6, "line-dasharray": [2, 2] },
      });
      applyBasemapConfig(map.current);
    });
    // Clicking empty map deselects; marker clicks are handled on the markers.
    map.current.on("click", (e) => {
      if (!e.originalEvent.target.closest(".ww-icon")) onSelectRef.current(null);
    });
    const ro = new ResizeObserver(() => map.current.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.current.remove();
    };
  }, []);

  // Redraw markers whenever the filtered list, selection, or pin edits change.
  useEffect(() => {
    markers.current.forEach((m) => m.remove());
    markers.current = projects.map((p) => {
      const sel = p.id === selected;
      const el = pinElement(p, sel, !!edits[p.id], () => onSelectRef.current(sel ? null : p.id));
      const m = new mapboxgl.Marker({ element: el, draggable: EDIT_MODE, clickTolerance: 4 }).setLngLat(lngLat(pos(p))).addTo(map.current);
      if (sel) el.style.zIndex = "2";
      if (EDIT_MODE) {
        m.on("dragstart", () => {
          el.dataset.dragged = "1";
        });
        m.on("dragend", () => {
          const { lat, lng } = m.getLngLat();
          updateEdits({ ...editsRef.current, [p.id]: [round5(lat), round5(lng)] });
        });
      }
      return m;
    });
    map.current.getSource("ww-areas")?.setData(areaFeatures(projects, pos));
  }, [projects, selected, edits]);

  // Fly to the selected project (tilted, to show 3D buildings); otherwise frame
  // everything that's visible from straight overhead.
  useEffect(() => {
    const p = projects.find((x) => x.id === selected);
    if (p) {
      // In full screen the project card floats over the map: keep the pin clear
      // of it (above the card on narrow screens, left of it on wide ones).
      const { clientWidth: w, clientHeight: h } = map.current.getContainer();
      const offset = !expanded ? [0, 0] : w < 700 ? [0, -h * 0.28] : [-200, 0];
      map.current.flyTo({
        offset,
        center: lngLat(pos(p)),
        // An area project zooms out enough to show its whole shaded area.
        zoom: p.areaRadius ? 13.25 : Math.max(map.current.getZoom(), 15.5),
        pitch: p.areaRadius ? 20 : 50,
        duration: 1200,
      });
    } else if (projects.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      projects.forEach((x) => bounds.extend(lngLat(pos(x))));
      // Extra top/bottom padding keeps pins clear of the Citywide panel and the
      // legend (or the taller pin edit panel in edit mode).
      map.current.fitBounds(bounds, {
        padding: { top: 130, left: 40, right: 60, bottom: EDIT_MODE ? 210 : 80 },
        maxZoom: 15,
        pitch: 0,
        bearing: 0,
        duration: 1000,
      });
    }
  }, [projects, selected, expanded]);

  return (
    <div
      ref={wrap}
      style={{
        position: expanded ? "fixed" : "relative",
        ...(expanded ? { inset: 0, zIndex: 2000 } : { height }),
        border: expanded ? "none" : "1px solid #D8D8D2",
        borderRadius: expanded ? 0 : 10,
        overflow: "hidden",
        background: "#E9EBE4",
      }}
    >
      <style>{PIN_CSS}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label={`Map of ${CITY.name} projects`} />

      {/* Sits under Mapbox's zoom/compass control in the top-right corner. */}
      <button
        onClick={toggleExpanded}
        aria-label={expanded ? "Exit full screen" : "Expand map to full screen"}
        title={expanded ? "Exit full screen (Esc)" : "Full screen"}
        style={{
          position: "absolute",
          top: 106,
          right: 10,
          zIndex: 2,
          width: 29,
          height: 29,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          border: "none",
          borderRadius: 4,
          background: "#FFFFFF",
          boxShadow: "0 0 0 2px rgba(0,0,0,0.1)",
          cursor: "pointer",
        }}
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#33363B" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          {expanded ? (
            <path d="M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5" />
          ) : (
            <path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5" />
          )}
        </svg>
      </button>

      {/* In full screen the sidebar is hidden, so the selected project's card floats over the map. */}
      {current && (
        <div
          style={{
            position: "absolute",
            right: 10,
            bottom: 38,
            zIndex: 4,
            width: "calc(100% - 20px)",
            maxWidth: 380,
            maxHeight: "min(55%, calc(100% - 160px))",
            overflowY: "auto",
            borderRadius: 8,
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
          }}
        >
          <button
            onClick={() => onSelect(null)}
            aria-label="Close project details"
            style={{
              position: "sticky",
              top: 8,
              float: "right",
              marginRight: 8,
              zIndex: 1,
              width: 28,
              height: 28,
              border: "none",
              borderRadius: 999,
              background: "rgba(23,25,28,0.75)",
              color: "#FFFFFF",
              fontSize: 16,
              lineHeight: "28px",
              cursor: "pointer",
            }}
          >
            ×
          </button>
          <ProjectCard key={current.id} p={current} defaultOpen />
        </div>
      )}

      {citywide.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            zIndex: 2,
            background: "#FFFFFF",
            borderRadius: 8,
            boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
            padding: "8px 10px",
            maxWidth: 230,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B6F76", marginBottom: 4 }}>
            Citywide
          </div>
          {citywide.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelect(p.id === selected ? null : p.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                width: "100%",
                textAlign: "left",
                padding: "4px 2px",
                border: "none",
                background: "none",
                fontFamily: "inherit",
                fontSize: 12.5,
                fontWeight: p.id === selected ? 700 : 500,
                color: "#17191C",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  flexShrink: 0,
                  background: PHASE_COLORS[p.phase],
                  transform: "rotate(45deg)",
                  borderRadius: 1.5,
                }}
              />
              {p.name}
            </button>
          ))}
        </div>
      )}

      {EDIT_MODE ? (
        <EditPanel
          // All moved pins, including ones hidden by the current filter.
          moved={PROJECTS.filter((p) => edits[p.id]).map((p) => ({ label: `${p.name} (id ${p.id})`, lines: [coordsLine(edits[p.id])] }))}
          onReset={() => updateEdits({})}
          file="src/data/projects.js"
        />
      ) : (
      /* Sits above the Mapbox logo, which Mapbox's terms require in the bottom-left. */
      <div
        style={{
          position: "absolute",
          bottom: 38,
          left: 10,
          zIndex: 2,
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          background: "rgba(255,255,255,0.94)",
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          padding: "6px 10px",
        }}
      >
        {PHASES.map((ph, i) => (
          <span key={ph} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#4A4E54" }}>
            <span style={{ width: 9, height: 9, background: PHASE_COLORS[i], transform: "rotate(45deg)", borderRadius: 1.5 }} />
            {ph}
          </span>
        ))}
      </div>
      )}
    </div>
  );
}
