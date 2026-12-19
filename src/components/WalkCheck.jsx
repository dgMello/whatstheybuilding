import { useEffect, useRef, useState } from "react";
import { COVERAGE } from "../data/sidewalks.js";
import { SCHOOLS } from "../data/schools.js";
import { CITY_BBOX, PATH_STYLE, fmtDistance, fmtMinutes, searchAddress, verdict } from "../data/walkcheck.js";
import { CITY } from "../city.config.js";
import { SectionLabel, condensed } from "./shared.jsx";

// The walk check's side panel: pick a start and an end (address, school, your
// location, or a tap on the map), then see the route's sidewalk coverage.
// State lives in SidewalksTab, since the map sets places too.

const stretchStyle = (cov) => (cov === "path" ? PATH_STYLE : COVERAGE[cov]);

const TONES = {
  good: { bg: "#E6F2EC", border: "#1F7A5C", color: "#14513D" },
  ok: { bg: "#FDF4DA", border: "#E0A100", color: "#6B4D00" },
  bad: { bg: "#FBE7E4", border: "#C0392B", color: "#7A1F14" },
};
const card = { background: "#FFFFFF", border: "1px solid #E4E4DF", borderRadius: 10, padding: "14px 14px" };
const smallButton = {
  fontFamily: "inherit",
  fontSize: 13,
  fontWeight: 600,
  padding: "6px 10px",
  borderRadius: 6,
  border: "1px solid #D8D8D2",
  background: "#FFFFFF",
  color: "#33363B",
  cursor: "pointer",
  whiteSpace: "nowrap",
};
const inBbox = ([lng, lat]) => lng >= CITY_BBOX[0] && lng <= CITY_BBOX[2] && lat >= CITY_BBOX[1] && lat <= CITY_BBOX[3];

function PlaceField({ which, place, setPlace, picking, setPicking }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const ctl = useRef(null);
  const label = which === "from" ? "Start" : "End";
  const marker = which === "from" ? "A" : "B";

  // Search as you type, after a short pause.
  useEffect(() => {
    const t = q.trim();
    if (t.length < 3) return setResults(null);
    const id = setTimeout(async () => {
      ctl.current?.abort();
      ctl.current = new AbortController();
      try {
        setResults(await searchAddress(t, ctl.current.signal));
        setErr(null);
      } catch (e) {
        if (e.name !== "AbortError") setErr(e.message);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  const choose = (p) => {
    setPlace(p);
    setQ("");
    setResults(null);
    setErr(null);
    setPicking(null);
  };

  const locate = () => {
    if (!navigator.geolocation) return setErr("This browser can't share your location.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const coords = [pos.coords.longitude, pos.coords.latitude];
        if (!inBbox(coords)) return setErr(`You seem to be outside ${CITY.name}. Search for an address instead.`);
        choose({ label: "My location", coords });
      },
      () => {
        setBusy(false);
        setErr("Couldn't get your location. Search for an address instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: which === "from" ? "#17191C" : "#F2B705",
            color: which === "from" ? "#FFFFFF" : "#17191C",
            fontSize: 12,
            fontWeight: 800,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {marker}
        </span>
        <span style={{ ...condensed, fontSize: 14, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#33363B" }}>
          {label}
        </span>
      </div>

      {place ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", border: "1px solid #D8D8D2", borderRadius: 6, background: "#F7F7F3" }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 600, color: "#17191C", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {place.label}
          </span>
          <button onClick={() => setPlace(null)} aria-label={`Clear ${label.toLowerCase()}`} style={{ ...smallButton, padding: "2px 8px" }}>
            ✕
          </button>
        </div>
      ) : (
        <>
          <div style={{ position: "relative" }}>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && results?.[0] && choose(results[0])}
              placeholder="Address or street…"
              aria-label={`${label} address`}
              style={{ width: "100%", padding: "10px 12px", fontSize: 15, border: "1px solid #D8D8D2", borderRadius: 6, fontFamily: "inherit" }}
            />
            {results && (
              <div
                role="listbox"
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  zIndex: 6,
                  marginTop: 4,
                  background: "#FFFFFF",
                  border: "1px solid #D8D8D2",
                  borderRadius: 6,
                  boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                  overflow: "hidden",
                }}
              >
                {results.length === 0 ? (
                  <div style={{ padding: "10px 12px", fontSize: 13.5, color: "#6B6F76" }}>No match near {CITY.name}.</div>
                ) : (
                  results.map((r, i) => (
                    <button
                      key={i}
                      role="option"
                      onClick={() => choose(r)}
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", borderTop: i ? "1px solid #F0F0EB" : "none", background: "#FFFFFF", fontFamily: "inherit", cursor: "pointer" }}
                    >
                      <span style={{ display: "block", fontSize: 14.5, color: "#17191C" }}>{r.label}</span>
                      <span style={{ display: "block", fontSize: 12, color: "#6B6F76" }}>{r.detail}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            <select
              value=""
              onChange={(e) => {
                const s = SCHOOLS.find((x) => x.id === e.target.value);
                if (s) choose({ label: s.name, coords: [s.coords[1], s.coords[0]], school: s.id });
              }}
              aria-label={`${label}: pick a school`}
              style={{ ...smallButton, paddingRight: 6 }}
            >
              <option value="">🏫 School…</option>
              {SCHOOLS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.grades})
                </option>
              ))}
            </select>
            <button onClick={locate} disabled={busy} style={smallButton}>
              {busy ? "Locating…" : "📍 My location"}
            </button>
            <button
              onClick={() => setPicking(picking === which ? null : which)}
              aria-pressed={picking === which}
              style={{ ...smallButton, ...(picking === which ? { background: "#17191C", color: "#F2B705", borderColor: "#17191C" } : {}) }}
            >
              {picking === which ? "Tap the map…" : "Tap on map"}
            </button>
          </div>
        </>
      )}
      {err && <p style={{ fontSize: 12.5, color: "#A3271B", margin: "5px 0 0" }}>{err}</p>}
    </div>
  );
}

function Breakdown({ a }) {
  const order = ["both", "one", "none", "path", "trail", "nodata", "highway"];
  const parts = order.filter((k) => a.totals[k] > 0);
  return (
    <div>
      <div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden", margin: "10px 0 6px" }} aria-hidden="true">
        {parts.map((k) => (
          <span key={k} style={{ width: `${(100 * a.totals[k]) / a.meters}%`, background: stretchStyle(k).color }} />
        ))}
      </div>
      <div style={{ display: "flex", gap: "4px 12px", flexWrap: "wrap" }}>
        {parts.map((k) => (
          <span key={k} style={{ fontSize: 12, color: "#4A4E54", display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: stretchStyle(k).color }} />
            {stretchStyle(k).label} {fmtDistance(a.totals[k])}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function WalkCheck({ from, setFrom, to, setTo, picking, setPicking, routes, routeIdx, setRouteIdx, status }) {
  const route = routes?.[routeIdx];
  const v = route && verdict(route.analysis);
  const tone = v && TONES[v.tone];
  return (
    <div>
      <div style={card}>
        <h2 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
          🚶 Check a walk
        </h2>
        <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "6px 0 12px", lineHeight: 1.5 }}>
          Pick a start and an end (an address, a school, your location, or a spot on the map) to see how much of the walk has
          sidewalks.
        </p>
        <PlaceField which="from" place={from} setPlace={setFrom} picking={picking} setPicking={setPicking} />
        {from && to && (
          <button
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            style={{ ...smallButton, margin: "-4px 0 8px" }}
          >
            ⇅ Swap
          </button>
        )}
        <PlaceField which="to" place={to} setPlace={setTo} picking={picking} setPicking={setPicking} />
      </div>

      {status === "loading" && <p style={{ fontSize: 13.5, color: "#6B6F76", margin: "12px 2px" }}>Finding a walking route…</p>}
      {status && status !== "loading" && <p style={{ fontSize: 13.5, color: "#A3271B", margin: "12px 2px" }}>{status}</p>}

      {route && (
        <div style={{ ...card, marginTop: 12 }}>
          <div style={{ background: tone.bg, borderLeft: `4px solid ${tone.border}`, borderRadius: 6, padding: "9px 12px", color: tone.color, fontWeight: 700, fontSize: 15 }}>
            {v.text}
          </div>
          <p style={{ fontSize: 13.5, color: "#33363B", margin: "10px 0 0" }}>
            <b>{fmtDistance(route.meters)}</b> · about {fmtMinutes(route.seconds)} at an adult's pace
          </p>
          {routes.length > 1 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
              {routes.map((r, i) => (
                <button
                  key={i}
                  onClick={() => setRouteIdx(i)}
                  aria-pressed={i === routeIdx}
                  style={{ ...smallButton, ...(i === routeIdx ? { background: "#17191C", color: "#FFFFFF", borderColor: "#17191C" } : {}) }}
                >
                  Route {i + 1}: {fmtDistance(r.meters)}, {fmtDistance(r.analysis.totals.none || 0)} without
                </button>
              ))}
            </div>
          )}
          <Breakdown a={route.analysis} />

          <div style={{ marginTop: 14 }}>
            <SectionLabel>Along the way</SectionLabel>
            {route.analysis.stretches.map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 10, padding: "7px 0", borderTop: "1px solid #F0F0EB" }}>
                <span style={{ paddingTop: 5 }}>
                  <span style={{ display: "block", width: 10, height: 10, borderRadius: "50%", background: stretchStyle(s.cov).color }} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#17191C" }}>
                    {s.street || "Path or walkway"}
                    {s.art && (s.cov === "none" || s.cov === "one") ? (
                      <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: "#7A1F14", background: "#FBE7E4", borderRadius: 4, padding: "1px 5px" }}>
                        BUSY ROAD
                      </span>
                    ) : null}
                  </span>
                  <span style={{ display: "block", fontSize: 12.5, color: "#4A4E54" }}>
                    {s.cov === "path" ? "Not a street in MassDOT's data: a path, walkway or driveway" : stretchStyle(s.cov).label}
                    {s.priv ? " · private way" : ""}
                  </span>
                </span>
                <span style={{ fontSize: 12.5, color: "#6B6F76", whiteSpace: "nowrap" }}>{fmtDistance(s.meters)}</span>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 11.5, color: "#8A8F98", lineHeight: 1.5, margin: "12px 0 0" }}>
            A guide, not a safety rating: it doesn't know about crossings, traffic, lighting or snow. Walk the route yourself
            before sending a child on their own. "One side" means the sidewalk may be across the street. Routes from
            Mapbox; sidewalks from MassDOT.
          </p>
        </div>
      )}
    </div>
  );
}
