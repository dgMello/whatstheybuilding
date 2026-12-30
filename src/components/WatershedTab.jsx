import { Suspense, lazy, useEffect, useState } from "react";
import DATA from "../data/watershed.json";
import { CITY } from "../city.config.js";
import { PROJECTS } from "../data/projects.js";
import { BASINS, LINKS, WBD_URL, areaAt, basinOf, fmtShare, waterNote } from "../data/watershed.js";
import { searchAddress } from "../data/walkcheck.js";
import { MapErrorBoundary, MapPlaceholder, useWide } from "./MapExplorer.jsx";
import { SectionLabel, condensed, track } from "./shared.jsx";

const WatershedMap = lazy(() => import("./WatershedMap.jsx"));

const PANEL_HEIGHT = "max(480px, calc(100vh - 300px))";
const MAIN = BASINS[0];
const card = { background: "#FFFFFF", border: "1px solid #E4E4DF", borderRadius: 10, padding: 14, marginBottom: 12 };
const heading = { ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 };
const body = { fontSize: 13.5, color: "#4A4E54", margin: "6px 0 0", lineHeight: 1.5 };
const linkButton = {
  ...condensed, fontSize: 14, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
  padding: "6px 0", border: "none", background: "none", color: "#2B5D8C", cursor: "pointer",
};

// Named streams and ponds that touch the town, noted ones first.
const WATERS = [...new Set([...DATA.streams, ...DATA.ponds].filter((w) => w.town && w.name).map((w) => w.name))].sort(
  (a, b) => !!waterNote(b) - !!waterNote(a) || a.localeCompare(b)
);
const pondAcres = (name) => DATA.ponds.filter((p) => p.name === name).reduce((t, p) => t + p.acres, 0);

function AddressSearch({ onPlace }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    setResults(null);
    setError(null);
    if (q.trim().length < 3) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      searchAddress(q.trim(), ctl.signal)
        .then(setResults)
        .catch((e) => e.name !== "AbortError" && setError("Address search isn't working right now. Tap the map instead."));
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  const pick = (r) => {
    onPlace({ label: r.label, coords: r.coords, searched: true });
    setQ("");
  };
  return (
    <div style={{ marginTop: 10 }}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && results?.[0] && pick(results[0])}
        placeholder="Type your address, or tap the map…"
        aria-label="Find an address"
        style={{ width: "100%", padding: "11px 14px", fontSize: 16, border: "1px solid #D8D8D2", borderRadius: 6, fontFamily: "inherit" }}
      />
      {error && <p style={body}>{error}</p>}
      {results?.length === 0 && <p style={body}>No {CITY.name} address matches that.</p>}
      {results?.map((r, i) => (
        <button
          key={i}
          onClick={() => pick(r)}
          style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 4px", border: "none", borderBottom: "1px solid #F0F0EB", background: "none", fontFamily: "inherit", fontSize: 14, color: "#17191C", cursor: "pointer" }}
        >
          {r.label} <span style={{ color: "#6B6F76", fontSize: 12.5 }}>{r.detail}</span>
        </button>
      ))}
    </div>
  );
}

function Answer({ place, onClear }) {
  const area = areaAt(place.coords, DATA.areas);
  const basin = area && basinOf(area.huc12);
  return (
    <div role="status" style={{ marginTop: 12, borderLeft: `5px solid ${basin?.color || "#8A8F98"}`, paddingLeft: 12 }}>
      <SectionLabel>{place.label}</SectionLabel>
      {basin ? (
        <>
          <div style={{ ...condensed, fontSize: 24, fontWeight: 800, color: basin.color, lineHeight: 1.1 }}>{basin.name} watershed</div>
          {basin.note && <p style={body}>{basin.note}</p>}
        </>
      ) : (
        <p style={{ ...body, marginTop: 0 }}>That spot is outside the area this map covers.</p>
      )}
      <button onClick={onClear} style={linkButton}>Clear</button>
    </div>
  );
}

function WaterCard({ name, onBack, onJumpProject }) {
  const info = waterNote(name);
  const size = pondAcres(name);
  const buried = DATA.streams.some((s) => s.name === name && s.under);
  const projects = PROJECTS.filter((p) => info?.projects?.includes(p.id));
  return (
    <div>
      <button onClick={onBack} style={linkButton}>← All streams and ponds</button>
      <div style={card}>
        <h3 style={heading}>{name}</h3>
        {size > 0 && <p style={body}>About {size < 10 ? size.toFixed(1) : Math.round(size)} acres.</p>}
        {info && <p style={body}>{info.note}</p>}
        {buried && <p style={body}>Parts of it run underground, shown dashed on the map.</p>}
        {projects.map((p) => (
          <button key={p.id} onClick={() => onJumpProject(p.id)} style={{ ...linkButton, display: "block", textAlign: "left" }}>
            See project: {p.name} →
          </button>
        ))}
      </div>
    </div>
  );
}

export default function WatershedTab({ onJumpProject }) {
  const wide = useWide();
  const [place, setPlace] = useState(null);
  const [water, setWater] = useState(null);

  // Counts that a spot was checked, never which one.
  const check = (p) => {
    setPlace(p);
    setWater(null);
    track("watershed-check", "Watershed check");
  };
  const openWater = (name) => {
    setWater(name);
    setPlace(null);
  };

  const height = wide ? PANEL_HEIGHT : "55vh";
  const map = (
    <MapErrorBoundary height={height} message="The map couldn't load. Address search still works.">
      <Suspense fallback={<MapPlaceholder height={height}>Loading map…</MapPlaceholder>}>
        <WatershedMap
          data={DATA}
          place={place}
          water={water}
          onPick={(coords) => check({ label: "Point on map", coords })}
          onWater={openWater}
          height={height}
        />
      </Suspense>
    </MapErrorBoundary>
  );
  const lookup = (
    <div style={card}>
      <h2 style={heading}>💧 Where does your street drain?</h2>
      <p style={body}>
        Rain that lands on your street ends up in a river. For {fmtShare(MAIN.percent)} of {CITY.name}, that's the {MAIN.name}.
      </p>
      <AddressSearch onPlace={check} />
      {place && <Answer place={place} onClear={() => setPlace(null)} />}
    </div>
  );
  const details = (
    <>
      {water ? (
        <WaterCard name={water} onBack={() => setWater(null)} onJumpProject={onJumpProject} />
      ) : (
        <>
          <div style={card}>
            <SectionLabel>{CITY.name}'s watersheds</SectionLabel>
            {BASINS.map((b) => (
              <div key={b.huc10} style={{ borderTop: "1px solid #F0F0EB", padding: "9px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14, fontWeight: 700, color: b.color }}>
                  <span>{b.name}</span>
                  <span>{fmtShare(b.percent)}</span>
                </div>
                {b.note && <p style={{ ...body, fontSize: 12.5, marginTop: 2 }}>{b.note}</p>}
              </div>
            ))}
          </div>
          <SectionLabel>Streams and ponds</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
            {WATERS.map((name) => (
              <button
                key={name}
                onClick={() => openWater(name)}
                style={{ padding: "8px 12px", borderRadius: 999, border: "1px solid #C9D9E8", background: "#FFFFFF", fontFamily: "inherit", fontSize: 13, fontWeight: 600, color: "#1F5F99", cursor: "pointer" }}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {LINKS.length > 0 && (
        <>
          <SectionLabel>Learn more</SectionLabel>
          {LINKS.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", fontSize: 13.5, color: "#2B5D8C", padding: "4px 0" }}>
              {l.label}
            </a>
          ))}
        </>
      )}
      <p style={{ fontSize: 11.5, color: "#6B6F76", lineHeight: 1.5, margin: "14px 0 0" }}>
        Drainage areas follow the shape of the land, from the{" "}
        <a href={WBD_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#6B6F76" }}>USGS Watershed Boundary Dataset</a>.
        Near a boundary, storm drain pipes can carry water the other way. Streams, ponds and the town line are ©
        OpenStreetMap contributors. Downloaded {DATA.generated}.
      </p>
    </>
  );

  if (!wide) {
    return (
      <>
        {lookup}
        <div style={{ marginBottom: 12 }}>{map}</div>
        {details}
      </>
    );
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 380px", gap: 16, alignItems: "start" }}>
      <div style={{ position: "sticky", top: 16 }}>{map}</div>
      <div style={{ maxHeight: PANEL_HEIGHT, overflowY: "auto", paddingRight: 4 }}>
        {lookup}
        {details}
      </div>
    </div>
  );
}
