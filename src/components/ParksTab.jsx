import { Suspense, lazy, useMemo, useState } from "react";
import { PARKS, PARK_FILTERS, PARK_TYPES, matchesFilter } from "../data/parks.js";
import { CITY } from "../city.config.js";
import { PHASES, PHASE_COLORS, PROJECTS } from "../data/projects.js";
import { MapErrorBoundary, MapPlaceholder, useWide } from "./MapExplorer.jsx";
import { Badge, SectionLabel, condensed, track } from "./shared.jsx";

const ParksMap = lazy(() => import("./ParksMap.jsx"));

const BY_ID = Object.fromEntries(PARKS.map((p) => [p.id, p]));
const SORTED = [...PARKS].sort((a, b) => a.name.localeCompare(b.name));
const PANEL_HEIGHT = "max(480px, calc(100vh - 300px))";

const card = { background: "#FFFFFF", border: "1px solid #E4E4DF", borderRadius: 10, padding: "14px 14px" };
const linkButton = {
  ...condensed,
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  padding: "6px 0",
  border: "none",
  background: "none",
  color: "#2B5D8C",
  cursor: "pointer",
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function Intro({ filter, setFilter, count }) {
  return (
    <div style={{ ...card, marginBottom: 12 }}>
      <h2 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
        🌳 Parks of {CITY.name}
      </h2>
      <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "6px 0 10px", lineHeight: 1.5 }}>
        Every park, playground, field and conservation area. Tap a park for amenities, hours
        and any public works projects there.
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {PARK_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            style={{
              ...condensed,
              fontSize: 13.5,
              fontWeight: 600,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              padding: "5px 11px",
              borderRadius: 999,
              border: filter === f ? "1.5px solid #17191C" : "1.5px solid #D8D8D2",
              background: filter === f ? "#17191C" : "#FFFFFF",
              color: filter === f ? "#F2B705" : "#4A4E54",
              whiteSpace: "nowrap",
              cursor: "pointer",
            }}
          >
            {f === "all" ? "All" : cap(f)}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 11.5, color: "#8A8F98", margin: "8px 0 0" }}>
        {count} {count === 1 ? "place" : "places"}
      </p>
    </div>
  );
}

function ParkRow({ p, onSelect }) {
  return (
    <button
      onClick={() => onSelect(p.id)}
      style={{
        display: "block",
        width: "100%",
        textAlign: "left",
        background: "#FFFFFF",
        border: "1px solid #E4E4DF",
        borderLeft: `4px solid ${PARK_TYPES[p.type].color}`,
        borderRadius: 8,
        padding: "9px 12px",
        marginBottom: 6,
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <div style={{ ...condensed, fontSize: 16.5, fontWeight: 700, textTransform: "uppercase", color: "#17191C", lineHeight: 1.15 }}>
        {p.name}
        {p.projects && (
          <span title="Has a public works project" style={{ marginLeft: 6, color: "#E8630A" }}>
            ◆
          </span>
        )}
      </div>
      <div style={{ fontSize: 12.5, color: "#6B6F76", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {[p.hood, ...p.amenities].filter(Boolean).join(" · ")}
      </div>
    </button>
  );
}

function ParkCard({ p, onBack, onJumpProject }) {
  const projects = (p.projects || []).map((id) => PROJECTS.find((x) => x.id === id)).filter(Boolean);
  const type = PARK_TYPES[p.type];
  return (
    <div>
      <button onClick={onBack} style={linkButton}>
        ← All parks
      </button>
      <div style={{ ...card, borderLeft: `5px solid ${type.color}` }}>
        <Badge color="#FFFFFF" bg={type.color}>
          {type.label}
        </Badge>
        <h3 style={{ ...condensed, fontSize: 24, fontWeight: 800, textTransform: "uppercase", margin: "8px 0 0", color: "#17191C", lineHeight: 1.1 }}>
          {p.name}
        </h3>
        {p.address && <p style={{ fontSize: 13, color: "#6B6F76", margin: "3px 0 0" }}>📍 {p.address}</p>}

        {p.amenities.length > 0 && (
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 10 }}>
            {p.amenities.map((a) => (
              <Badge key={a} color="#33363B" bg="#ECEEE6">
                {a}
              </Badge>
            ))}
          </div>
        )}

        {p.about && <p style={{ fontSize: 14, lineHeight: 1.55, color: "#33363B", margin: "12px 0 0" }}>{p.about}</p>}
        {p.hours && (
          <p style={{ fontSize: 13.5, lineHeight: 1.5, color: "#33363B", margin: "10px 0 0" }}>
            <strong>Hours:</strong> {p.hours}
          </p>
        )}

        {projects.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <SectionLabel>What's changing</SectionLabel>
            {projects.map((pr) => (
              <button
                key={pr.id}
                onClick={() => onJumpProject(pr.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  textAlign: "left",
                  background: "#FAFAF8",
                  border: "1px solid #E4E4DF",
                  borderLeft: `4px solid ${PHASE_COLORS[pr.phase]}`,
                  borderRadius: 8,
                  padding: "9px 12px",
                  marginBottom: 6,
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ ...condensed, display: "block", fontSize: 16, fontWeight: 700, textTransform: "uppercase", color: "#17191C" }}>
                    {pr.name}
                  </span>
                  <span style={{ display: "block", fontSize: 12, color: "#2B5D8C", marginTop: 1 }}>See project →</span>
                </span>
                <span
                  style={{
                    ...condensed,
                    fontSize: 12.5,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: PHASE_COLORS[pr.phase],
                    whiteSpace: "nowrap",
                  }}
                >
                  {PHASES[pr.phase]}
                </span>
              </button>
            ))}
          </div>
        )}

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${p.coords[0]},${p.coords[1]}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...linkButton, display: "inline-block", marginTop: 10, textDecoration: "none" }}
        >
          Directions ↗
        </a>
      </div>
    </div>
  );
}

export default function ParksTab({ onJumpProject }) {
  const wide = useWide();
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  const shown = useMemo(() => SORTED.filter((p) => matchesFilter(p, filter)), [filter]);
  const park = selected && BY_ID[selected];

  const select = (id) => {
    const p = id && BY_ID[id];
    setSelected(p ? id : null);
    if (p) track(`park-${p.id}`, p.name);
  };

  const panel = park ? (
    <ParkCard key={park.id} p={park} onBack={() => setSelected(null)} onJumpProject={onJumpProject} />
  ) : shown.length === 0 ? (
    <p style={{ fontSize: 13.5, color: "#6B6F76" }}>No parks match that filter.</p>
  ) : (
    shown.map((p) => <ParkRow key={p.id} p={p} onSelect={select} />)
  );

  const mapHeight = wide ? PANEL_HEIGHT : "50vh";
  const map = (
    <MapErrorBoundary height={mapHeight} message="The map couldn't load. The park list still works.">
      <Suspense fallback={<MapPlaceholder height={mapHeight}>Loading map…</MapPlaceholder>}>
        <ParksMap parks={shown} allParks={PARKS} selected={selected} onSelect={select} height={mapHeight} />
      </Suspense>
    </MapErrorBoundary>
  );

  const finePrint = (
    <p style={{ fontSize: 11.5, color: "#8A8F98", lineHeight: 1.5, margin: "14px 0 0" }}>
      Park outlines come from OpenStreetMap and may not match property lines exactly. Hours change seasonally; confirm with {CITY.recreation.name}
      {CITY.recreation.phone && (
        <>
          ,{" "}
          <a href={`tel:${CITY.recreation.phone.replace(/\D/g, "")}`} style={{ color: "#6B6F76" }}>
            {CITY.recreation.phone}
          </a>
        </>
      )}
      . Locations and outlines © OpenStreetMap contributors (ODbL).
    </p>
  );

  const top = <Intro filter={filter} setFilter={setFilter} count={shown.length} />;

  if (!wide) {
    return (
      <>
        {top}
        <div style={{ marginBottom: 12 }}>{map}</div>
        {panel}
        {finePrint}
      </>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 380px", gap: 16, alignItems: "start" }}>
      <div style={{ position: "sticky", top: 16 }}>{map}</div>
      <div style={{ maxHeight: PANEL_HEIGHT, overflowY: "auto", paddingRight: 4 }}>
        {top}
        {panel}
        {finePrint}
      </div>
    </div>
  );
}
