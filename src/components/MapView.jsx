import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { PHASES, PHASE_COLORS, WOBURN_CENTER, WOBURN_ZOOM } from "../data/projects.js";

// Free CARTO basemap built on OpenStreetMap data — no API key needed.
const TILES = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const PIN_CSS = `
  .ww-icon { background: none; border: none; }
  .ww-pin {
    position: absolute; inset: 0; margin: auto;
    width: 18px; height: 18px; border: 2.5px solid #FFFFFF; border-radius: 3px;
    transform: rotate(45deg); box-shadow: 0 1px 4px rgba(0,0,0,0.35);
    transition: transform 0.15s ease;
  }
  .ww-icon:hover .ww-pin { transform: rotate(45deg) scale(1.2); }
  .ww-pin.sel { width: 24px; height: 24px; }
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
  .leaflet-tooltip.ww-tip {
    font-family: 'Public Sans', system-ui, sans-serif; font-size: 12.5px; font-weight: 700;
    color: #17191C; border: none; border-radius: 4px; padding: 4px 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  }
`;

function pinIcon(p, sel) {
  const c = PHASE_COLORS[p.phase];
  const halo = sel ? `, 0 0 0 7px ${c}55` : "";
  // Projects under construction get a pulsing ring so active work stands out.
  const pulse = p.phase === 2 ? `<div class="ww-pulse" style="background:${c}"></div>` : "";
  return L.divIcon({
    className: "ww-icon",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `${pulse}<div class="ww-pin${sel ? " sel" : ""}" style="background:${c};box-shadow:0 1px 4px rgba(0,0,0,0.35)${halo}"></div>`,
  });
}

export default function MapView({ projects, citywide, selected, onSelect, height }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: false }).setView(WOBURN_CENTER, WOBURN_ZOOM);
    L.control.zoom({ position: "topright" }).addTo(map.current);
    L.tileLayer(TILES, { attribution: ATTRIBUTION, subdomains: "abcd", maxZoom: 19 }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    map.current.on("click", () => onSelectRef.current(null));
    const ro = new ResizeObserver(() => map.current.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.current.remove();
    };
  }, []);

  // Redraw markers whenever the filtered list or selection changes.
  useEffect(() => {
    layer.current.clearLayers();
    projects.forEach((p) => {
      const sel = p.id === selected;
      const m = L.marker(p.coords, { icon: pinIcon(p, sel), zIndexOffset: sel ? 1000 : 0, keyboard: true, title: p.name })
        .on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectRef.current(sel ? null : p.id);
        })
        .bindTooltip(p.name, { direction: "top", offset: [0, -14], className: "ww-tip", permanent: sel });
      layer.current.addLayer(m);
    });
  }, [projects, selected]);

  // Fly to the selected project; otherwise frame everything that's visible.
  useEffect(() => {
    const p = projects.find((x) => x.id === selected);
    if (p) {
      map.current.flyTo(p.coords, Math.max(map.current.getZoom(), 15), { duration: 0.6 });
    } else if (projects.length > 0) {
      // Extra top/bottom padding keeps pins clear of the Citywide panel and legend.
      map.current.flyToBounds(L.latLngBounds(projects.map((x) => x.coords)), {
        paddingTopLeft: [40, 130],
        paddingBottomRight: [40, 70],
        maxZoom: 15,
        duration: 0.6,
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
            zIndex: 1000,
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

      <div
        style={{
          position: "absolute",
          bottom: 22,
          left: 10,
          zIndex: 1000,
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
