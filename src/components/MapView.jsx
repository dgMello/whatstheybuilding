import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { PHASES, PHASE_COLORS, WOBURN_CENTER, WOBURN_ZOOM } from "../data/projects.js";

// Mapbox *public* token — safe to ship in the browser bundle. It's restricted
// to woburnworks.com (+ the Amplify preview URL) in the Mapbox account's token
// settings, so it can't be used from other sites.
mapboxgl.accessToken =
  "pk.eyJ1IjoiZG91Z2xhcy1nci1tZWxsbyIsImEiOiJjbXczcDVneWswM3NiMnhwdHVyNzRydjRsIn0.TBRiiNqB21R0zyJL2g_eMg";

// Mapbox Standard style (3D buildings, smooth vector zoom), muted via the
// "faded" theme so the phase-colored pins stand out.
const STYLE = "mapbox://styles/mapbox/standard";
const BASEMAP_CONFIG = { theme: "faded", lightPreset: "day", showPointOfInterestLabels: false };

// Projects are stored as [lat, lng]; Mapbox wants [lng, lat].
const lngLat = ([lat, lng]) => [lng, lat];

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
`;

function pinElement(p, sel, onClick) {
  const c = PHASE_COLORS[p.phase];
  const el = document.createElement("div");
  el.className = `ww-icon${sel ? " sel" : ""}`;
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

  useEffect(() => {
    map.current = new mapboxgl.Map({
      container: el.current,
      style: STYLE,
      center: lngLat(WOBURN_CENTER),
      zoom: WOBURN_ZOOM,
    });
    map.current.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");
    map.current.on("style.load", () => {
      Object.entries(BASEMAP_CONFIG).forEach(([k, v]) => map.current.setConfigProperty("basemap", k, v));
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

  // Redraw markers whenever the filtered list or selection changes.
  useEffect(() => {
    markers.current.forEach((m) => m.remove());
    markers.current = projects.map((p) => {
      const sel = p.id === selected;
      const m = new mapboxgl.Marker({ element: pinElement(p, sel, () => onSelectRef.current(sel ? null : p.id)) })
        .setLngLat(lngLat(p.coords))
        .addTo(map.current);
      if (sel) m.getElement().style.zIndex = "2";
      return m;
    });
  }, [projects, selected]);

  // Fly to the selected project (tilted, to show 3D buildings); otherwise frame
  // everything that's visible from straight overhead.
  useEffect(() => {
    const p = projects.find((x) => x.id === selected);
    if (p) {
      map.current.flyTo({
        center: lngLat(p.coords),
        zoom: Math.max(map.current.getZoom(), 15.5),
        pitch: 50,
        duration: 1200,
      });
    } else if (projects.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      projects.forEach((x) => bounds.extend(lngLat(x.coords)));
      // Extra top/bottom padding keeps pins clear of the Citywide panel and legend.
      map.current.fitBounds(bounds, {
        padding: { top: 130, left: 40, right: 60, bottom: 80 },
        maxZoom: 15,
        pitch: 0,
        bearing: 0,
        duration: 1000,
      });
    }
  }, [projects, selected]);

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
      <style>{PIN_CSS}</style>
      <div ref={el} style={{ position: "absolute", inset: 0 }} role="region" aria-label="Map of Woburn projects" />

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

      {/* Sits above the Mapbox logo, which Mapbox's terms require in the bottom-left. */}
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
    </div>
  );
}
