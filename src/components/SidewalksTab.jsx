import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import DATA from "../data/sidewalk-streets.json";
import { CITY } from "../city.config.js";
import TOTALS from "../data/sidewalk-totals.json";
import { COVERAGE, MASSDOT_URL, SIDEWALK_FILTERS, describeWidths, fmtMiles } from "../data/sidewalks.js";
import { analyzeRoute, walkingRoutes } from "../data/walkcheck.js";
import { MapErrorBoundary, MapPlaceholder, useWide } from "./MapExplorer.jsx";
import WalkCheck from "./WalkCheck.jsx";
import { CONTACT_EMAIL, SectionLabel, condensed, track } from "./shared.jsx";

const SidewalksMap = lazy(() => import("./SidewalksMap.jsx"));

const SEGMENTS = DATA.segments;
const BY_STREET = new Map();
for (const s of SEGMENTS) {
  if (!BY_STREET.has(s.street)) BY_STREET.set(s.street, []);
  BY_STREET.get(s.street).push(s);
}
const STREET_NAMES = [...BY_STREET.keys()].filter((n) => BY_STREET.get(n).some((s) => s.cov !== "highway"));

// Public streets with the most miles of no sidewalk (one side counts half),
// the default list when nothing is selected.
const GAP_RANKING = STREET_NAMES.map((name) => {
  const segs = BY_STREET.get(name).filter((s) => !s.priv);
  const none = segs.filter((s) => s.cov === "none").reduce((t, s) => t + s.miles, 0);
  const one = segs.filter((s) => s.cov === "one").reduce((t, s) => t + s.miles, 0);
  return { name, none, one, gap: none + one / 2 };
})
  .filter((g) => g.gap > 0)
  .sort((a, b) => b.gap - a.gap)
  .slice(0, 15);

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
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function Dot({ cov }) {
  return (
    <span
      style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: COVERAGE[cov].color, flexShrink: 0 }}
    />
  );
}

function Summary({ filter, setFilter }) {
  return (
    <div style={card}>
      <h2 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
        🚶 Sidewalks in {CITY.name}
      </h2>
      <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "6px 0 10px", lineHeight: 1.5 }}>
        Which streets have a sidewalk on both sides, one side, or none. Tap a street for details.
      </p>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {["both", "one", "none"].map((k) => (
          <div key={k}>
            <div style={{ ...condensed, fontSize: 24, fontWeight: 800, color: COVERAGE[k].color, lineHeight: 1 }}>{TOTALS[k]}</div>
            <div style={{ fontSize: 11.5, color: "#6B6F76", marginTop: 2 }}>miles, {COVERAGE[k].label.toLowerCase()}</div>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 11.5, color: "#8A8F98", margin: "8px 0 10px", lineHeight: 1.45 }}>
        Public streets. {TOTALS.nodata} miles have no sidewalk data; {TOTALS.private} miles of private ways
        {TOTALS.trail ? ` and ${TOTALS.trail} miles of walking trails` : ""} aren't counted.
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {SIDEWALK_FILTERS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            aria-pressed={filter === k}
            style={{
              ...condensed,
              fontSize: 13.5,
              fontWeight: 600,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              padding: "5px 11px",
              borderRadius: 999,
              border: filter === k ? "1.5px solid #17191C" : "1.5px solid #D8D8D2",
              background: filter === k ? "#17191C" : "#FFFFFF",
              color: filter === k ? "#F2B705" : "#4A4E54",
              whiteSpace: "nowrap",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function StreetSearch({ onSelect }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const starts = STREET_NAMES.filter((n) => n.toLowerCase().startsWith(t));
    const contains = STREET_NAMES.filter((n) => !n.toLowerCase().startsWith(t) && n.toLowerCase().includes(t));
    return [...starts, ...contains].slice(0, 8);
  }, [q]);
  const pick = (n) => {
    onSelect(n);
    setQ("");
  };
  return (
    <div style={{ position: "relative" }}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && results[0] && pick(results[0])}
        placeholder="Find a street…"
        aria-label="Find a street"
        style={{
          width: "100%",
          padding: "11px 14px",
          fontSize: 15,
          border: "1px solid #D8D8D2",
          borderRadius: 6,
          background: "#FFFFFF",
          fontFamily: "inherit",
        }}
      />
      {q.trim() && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            zIndex: 5,
            marginTop: 4,
            background: "#FFFFFF",
            border: "1px solid #D8D8D2",
            borderRadius: 6,
            boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
            overflow: "hidden",
          }}
        >
          {results.length === 0 ? (
            <div style={{ padding: "10px 14px", fontSize: 13.5, color: "#6B6F76" }}>No {CITY.name} street matches “{q}”.</div>
          ) : (
            results.map((n) => (
              <button
                key={n}
                role="option"
                onClick={() => pick(n)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "10px 14px",
                  border: "none",
                  borderTop: "1px solid #F0F0EB",
                  background: "#FFFFFF",
                  fontFamily: "inherit",
                  fontSize: 14.5,
                  color: "#17191C",
                  cursor: "pointer",
                }}
              >
                {n}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function StreetCard({ name, onBack }) {
  const segs = BY_STREET.get(name) || [];
  const total = segs.reduce((t, s) => t + s.miles, 0);
  const priv = segs.length > 0 && segs.every((s) => s.priv);
  const subject = encodeURIComponent(`Sidewalk correction: ${name}`);
  return (
    <div>
      <button onClick={onBack} style={linkButton}>
        ← All streets
      </button>
      <div style={card}>
        <h3 style={{ ...condensed, fontSize: 24, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
          {name}
        </h3>
        <p style={{ fontSize: 12.5, color: "#6B6F76", margin: "3px 0 10px" }}>
          {fmtMiles(total)} in {CITY.name}{priv ? " · private or unaccepted way" : ""}
        </p>
        <SectionLabel>Sidewalks along this street</SectionLabel>
        {segs.map((s) => (
          <div key={s.id} style={{ display: "flex", gap: 10, padding: "8px 0", borderTop: "1px solid #F0F0EB" }}>
            <span style={{ paddingTop: 4 }}>
              <Dot cov={s.cov} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#17191C" }}>
                {COVERAGE[s.cov].label}
                {s.priv && !priv ? <span style={{ fontWeight: 500, color: "#6B6F76" }}> · private part</span> : null}
              </span>
              {describeWidths(s) && <span style={{ display: "block", fontSize: 12.5, color: "#4A4E54" }}>{describeWidths(s)}</span>}
              {s.unk && <span style={{ display: "block", fontSize: 12, color: "#8A5A00" }}>The other side isn't recorded.</span>}
              {s.cov === "nodata" && <span style={{ display: "block", fontSize: 12.5, color: "#4A4E54" }}>MassDOT has no sidewalk record here.</span>}
              {s.note && <span style={{ display: "block", fontSize: 12.5, color: "#4A4E54" }}>{s.note}</span>}
            </span>
            <span style={{ fontSize: 12.5, color: "#6B6F76", whiteSpace: "nowrap" }}>{fmtMiles(s.miles)}</span>
          </div>
        ))}
        <p style={{ fontSize: 12.5, color: "#4A4E54", margin: "12px 0 0", lineHeight: 1.5 }}>
          Does this look wrong?{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=${subject}`} style={{ color: "#2B5D8C", fontWeight: 600 }}>
            Tell us
          </a>{" "}
          what's really there, and we'll check it.
        </p>
      </div>
    </div>
  );
}

function GapList({ onSelect }) {
  return (
    <div>
      <SectionLabel>Streets with the most missing sidewalk</SectionLabel>
      {GAP_RANKING.map((g) => (
        <button
          key={g.name}
          onClick={() => onSelect(g.name)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            width: "100%",
            textAlign: "left",
            background: "#FFFFFF",
            border: "1px solid #E4E4DF",
            borderLeft: `4px solid ${COVERAGE.none.color}`,
            borderRadius: 8,
            padding: "9px 12px",
            marginBottom: 6,
            fontFamily: "inherit",
            cursor: "pointer",
          }}
        >
          <span style={{ flex: 1, minWidth: 0, ...condensed, fontSize: 16.5, fontWeight: 700, textTransform: "uppercase", color: "#17191C" }}>
            {g.name}
          </span>
          <span style={{ fontSize: 12, color: "#4A4E54", textAlign: "right", whiteSpace: "nowrap" }}>
            {g.none > 0 && <span style={{ display: "block" }}>{fmtMiles(g.none)} none</span>}
            {g.one > 0 && <span style={{ display: "block" }}>{fmtMiles(g.one)} one side</span>}
          </span>
        </button>
      ))}
      <p style={{ fontSize: 11.5, color: "#8A8F98", margin: "4px 0 0" }}>Public streets; one-side stretches count half in the ranking.</p>
    </div>
  );
}

function ModeSwitch({ mode, setMode }) {
  return (
    <div role="tablist" style={{ display: "flex", background: "#ECECE6", borderRadius: 8, padding: 3, marginBottom: 12 }}>
      {[
        ["streets", "Street map"],
        ["walk", "Check a walk"],
      ].map(([k, label]) => (
        <button
          key={k}
          role="tab"
          aria-selected={mode === k}
          onClick={() => setMode(k)}
          style={{
            flex: 1,
            ...condensed,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            padding: "7px 8px",
            border: "none",
            borderRadius: 6,
            background: mode === k ? "#FFFFFF" : "transparent",
            boxShadow: mode === k ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
            color: mode === k ? "#17191C" : "#6B6F76",
            cursor: "pointer",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// Walking routes between two places, each matched against the sidewalk data.
// The route with the least no-sidewalk distance comes first, unless it's much
// longer than the shortest.
function useWalk(from, to) {
  const [routes, setRoutes] = useState(null);
  const [routeIdx, setRouteIdx] = useState(0);
  const [status, setStatus] = useState(null);
  useEffect(() => {
    setRoutes(null);
    setStatus(null);
    if (!from || !to) return;
    const ctl = new AbortController();
    setStatus("loading");
    walkingRoutes(from.coords, to.coords, ctl.signal)
      .then((rs) => {
        const analyzed = rs.map((r) => ({ ...r, analysis: analyzeRoute(r.coords, SEGMENTS) }));
        const shortest = Math.min(...analyzed.map((r) => r.meters));
        let best = 0;
        analyzed.forEach((r, i) => {
          const none = (x) => x.analysis.totals.none || 0;
          if (r.meters <= shortest * 1.25 && none(r) < none(analyzed[best])) best = i;
        });
        setRoutes(analyzed);
        setRouteIdx(best);
        setStatus(null);
        track("walk-check", "Walk check");
      })
      .catch((e) => e.name !== "AbortError" && setStatus(e.message || "Couldn't find a walking route."));
    return () => ctl.abort();
  }, [from, to]);
  return { routes, routeIdx, setRouteIdx, status };
}

export default function SidewalksTab() {
  const wide = useWide();
  const [filter, setFilter] = useState("all");
  const [street, setStreet] = useState(null);
  const [mode, setMode] = useState("streets");
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [picking, setPicking] = useState(null);
  const walk = useWalk(from, to);
  const place = (which, coords, label = "Point on map") => (which === "from" ? setFrom : setTo)({ label, coords });

  // A tap on the map in walk mode sets the place being picked, or the first empty one.
  const onPick = (coords) => {
    const which = picking || (!from ? "from" : !to ? "to" : null);
    if (!which) return;
    place(which, coords);
    setPicking(null);
  };
  // A school on the map: in walk mode it fills the place being picked (or the end).
  const onSchool = (s) => {
    const coords = [s.coords[1], s.coords[0]];
    const which = mode === "walk" ? picking || (!from && to ? "from" : "to") : "to";
    setMode("walk");
    place(which, coords, s.name);
    setPicking(null);
  };

  const select = (name) => {
    setStreet(name);
    if (name) track(`sidewalk-${slug(name)}`, name);
  };

  const mapHeight = wide ? PANEL_HEIGHT : "50vh";
  const map = (
    <MapErrorBoundary height={mapHeight} message="The map couldn't load. Street search still works.">
      <Suspense fallback={<MapPlaceholder height={mapHeight}>Loading map…</MapPlaceholder>}>
        <SidewalksMap
          segments={SEGMENTS}
          filter={mode === "walk" ? "walk" : filter}
          selectedStreet={mode === "walk" ? null : street}
          onSelect={select}
          height={mapHeight}
          walk={mode === "walk" ? { from, to, route: walk.routes?.[walk.routeIdx], others: walk.routes?.filter((_, i) => i !== walk.routeIdx) } : null}
          picking={mode === "walk" && (picking || !from || !to)}
          onPick={onPick}
          onMovePlace={(which, coords) => place(which, coords)}
          onSchool={onSchool}
        />
      </Suspense>
    </MapErrorBoundary>
  );
  const modeSwitch = <ModeSwitch mode={mode} setMode={setMode} />;
  const top = (
    <>
      {modeSwitch}
      <Summary filter={filter} setFilter={setFilter} />
      <div style={{ margin: "12px 0" }}>
        <StreetSearch onSelect={select} />
      </div>
    </>
  );
  const panel = street ? <StreetCard key={street} name={street} onBack={() => select(null)} /> : <GapList onSelect={select} />;
  const walkCheck = <WalkCheck {...{ from, setFrom, to, setTo, picking, setPicking }} {...walk} />;
  const finePrint = (
    <p style={{ fontSize: 11.5, color: "#8A8F98", lineHeight: 1.5, margin: "14px 0 0" }}>
      Source:{" "}
      <a href={MASSDOT_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#6B6F76" }}>
        MassDOT Road Inventory
      </a>{" "}
      (public domain), downloaded {DATA.generated}. MassDOT notes its records aren't always accurate or up to date.
      Left and right follow the direction MassDOT surveyed the road in.
    </p>
  );

  if (!wide) {
    return mode === "walk" ? (
      <>
        {modeSwitch}
        <div style={{ marginBottom: 12 }}>{map}</div>
        {walkCheck}
        {finePrint}
      </>
    ) : (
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
        {mode === "walk" ? (
          <>
            {modeSwitch}
            {walkCheck}
          </>
        ) : (
          <>
            {top}
            {panel}
          </>
        )}
        {finePrint}
      </div>
    </div>
  );
}
