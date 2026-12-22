import { Component, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { PHASES, PHASE_COLORS } from "../data/projects.js";
import ProjectCard from "./ProjectCard.jsx";
import { SectionLabel, condensed } from "./shared.jsx";

// Mapbox GL is over 90% of the JS, so it loads as its own chunk: the project list
// renders right away and the map fills in when it arrives.
const MapView = lazy(() => import("./MapView.jsx"));

// Map + sidebar fill the viewport below the header and filters on desktop.
const PANEL_HEIGHT = "max(480px, calc(100vh - 380px))";

export function MapPlaceholder({ height, children }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height,
        padding: 16,
        textAlign: "center",
        fontSize: 14,
        color: "#6B6F76",
        border: "1px solid #D8D8D2",
        borderRadius: 10,
        background: "#E9EBE4",
      }}
    >
      {children}
    </div>
  );
}

// Keeps the project list usable if the map can't load (failed chunk download,
// a stale tab after a deploy, no WebGL) instead of blanking the whole page.
export class MapErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    // A short notice, not a map-sized box: on phones the list sits below the
    // map, and a tall empty box would push it off the screen.
    return (
      <MapPlaceholder height="auto">
        <div>
          {this.props.message || "The map couldn't load. The project list still works."}{" "}
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: 0,
              border: "none",
              background: "none",
              fontFamily: "inherit",
              fontSize: "inherit",
              color: "#2B5D8C",
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </MapPlaceholder>
    );
  }
}

export function useWide(minWidth = 900) {
  const query = `(min-width: ${minWidth}px)`;
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return wide;
}

function ProjectRow({ p, onSelect }) {
  return (
    <button
      onClick={() => onSelect(p.id)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        textAlign: "left",
        background: "#FFFFFF",
        border: "1px solid #E4E4DF",
        borderLeft: `4px solid ${PHASE_COLORS[p.phase]}`,
        borderRadius: 8,
        padding: "10px 12px",
        marginBottom: 8,
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            ...condensed,
            fontSize: 17,
            fontWeight: 700,
            textTransform: "uppercase",
            color: "#17191C",
            lineHeight: 1.15,
          }}
        >
          {p.name}
        </div>
        <div style={{ fontSize: 12.5, color: "#6B6F76", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          📍 {p.location}
        </div>
      </div>
      <span
        style={{
          ...condensed,
          fontSize: 12.5,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: PHASE_COLORS[p.phase],
          whiteSpace: "nowrap",
        }}
      >
        {PHASES[p.phase]}
      </span>
    </button>
  );
}

export default function MapExplorer({ projects, selected, onSelect }) {
  const wide = useWide();
  const mapped = useMemo(() => projects.filter((p) => p.coords), [projects]);
  const citywide = useMemo(() => projects.filter((p) => !p.coords), [projects]);
  const current = projects.find((p) => p.id === selected);

  const panel = current ? (
    <div>
      <button
        onClick={() => onSelect(null)}
        style={{
          ...condensed,
          fontSize: 14,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          padding: "6px 0",
          marginBottom: 6,
          border: "none",
          background: "none",
          color: "#2B5D8C",
          cursor: "pointer",
        }}
      >
        ← All projects
      </button>
      <ProjectCard key={current.id} p={current} defaultOpen />
    </div>
  ) : (
    <div>
      <SectionLabel>
        {projects.length} project{projects.length === 1 ? "" : "s"} · tap one to see its status
      </SectionLabel>
      {projects.map((p) => (
        <ProjectRow key={p.id} p={p} onSelect={onSelect} />
      ))}
    </div>
  );

  const mapHeight = wide ? PANEL_HEIGHT : "56vh";
  const map = (
    <MapErrorBoundary height={mapHeight}>
      <Suspense fallback={<MapPlaceholder height={mapHeight}>Loading map…</MapPlaceholder>}>
        <MapView projects={mapped} citywide={citywide} selected={selected} onSelect={onSelect} height={mapHeight} />
      </Suspense>
    </MapErrorBoundary>
  );

  if (!wide) {
    return (
      <>
        <div style={{ marginBottom: 12 }}>{map}</div>
        {panel}
      </>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 380px", gap: 16, alignItems: "start" }}>
      <div style={{ position: "sticky", top: 16 }}>{map}</div>
      <div style={{ maxHeight: PANEL_HEIGHT, overflowY: "auto", paddingRight: 4 }}>{panel}</div>
    </div>
  );
}
