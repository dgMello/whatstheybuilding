import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import STREET_DATA from "../data/streets.json";
import { CITY } from "../city.config.js";
import {
  NO_REPORT_COLOR,
  PLOW_API_URL,
  PLOW_STATUSES,
  REPORT_COOLDOWN,
  blockTally,
  fetchReports,
  reportedAgo,
  sendReport,
  timeAgo,
} from "../data/plow.js";
import { MapErrorBoundary, MapPlaceholder, useWide } from "./MapExplorer.jsx";
import { SITE_HOST, SectionLabel, condensed, track } from "./shared.jsx";

const PlowMap = lazy(() => import("./PlowMap.jsx"));

// Long streets are split into blocks ("sections") so a report only covers what
// someone can see; short streets are a single section. Reports are keyed by
// section id. See scripts/street-sections.mjs.
const STREETS = STREET_DATA.streets;
const STREET_BY_ID = Object.fromEntries(STREETS.map((s) => [s.id, s]));
const SECTIONS = STREETS.flatMap((st) => st.sections.map((sec) => ({ ...sec, street: st.id, name: st.name })));
const BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const sectionName = (sec) => (sec.label ? `${sec.name} · ${sec.label}` : sec.name);

// Meters from a point to the nearest part of a section's lines.
function distanceTo([lng, lat], sec) {
  const k = Math.cos((lat * Math.PI) / 180);
  const xy = ([x, y]) => [(x - lng) * k * 111320, (y - lat) * 111320];
  let best = Infinity;
  for (const line of sec.lines) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = xy(line[i - 1]);
      const [bx, by] = xy(line[i]);
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
  }
  return best;
}
const PANEL_HEIGHT = "max(480px, calc(100vh - 300px))";
const REFRESH_MS = 60_000;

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

// Prefix matches first ("main" → Main Street before Charmain Road).
function searchStreets(q) {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const starts = [], contains = [];
  for (const s of STREETS) {
    const n = s.name.toLowerCase();
    if (n.startsWith(t)) starts.push(s);
    else if (n.includes(t)) contains.push(s);
    if (starts.length >= 8) break;
  }
  return [...starts, ...contains].slice(0, 8);
}

function StatusDot({ status, size = 10 }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        background: PLOW_STATUSES[status]?.color || NO_REPORT_COLOR,
        flexShrink: 0,
      }}
    />
  );
}

const tallyFor = (streetId, reports) => blockTally(STREET_BY_ID[streetId].sections.map((s) => s.id), reports);

function Summary({ reports, storm, now, updatedAt, error }) {
  const counts = { plowed: 0, partial: 0, not: 0 };
  Object.values(reports).forEach((r) => counts[r.status]++);
  const total = counts.plowed + counts.partial + counts.not;
  return (
    <div style={card}>
      <h2 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
        ❄️ Has your street been plowed?
      </h2>
      <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "6px 0 10px", lineHeight: 1.5 }}>
        Neighbors report what their street looks like. Find yours and add a report in one tap.
      </p>
      {!PLOW_API_URL ? (
        <p style={{ fontSize: 13, color: "#8A5A00", background: "#FFF4D6", borderRadius: 6, padding: "7px 10px", margin: 0 }}>
          Reporting isn't live yet. Check back soon.
        </p>
      ) : (
        <>
          <p style={{ fontSize: 12.5, fontWeight: 600, color: "#2B5D8C", background: "#E8F0F8", borderRadius: 6, padding: "6px 10px", margin: "0 0 10px" }}>
            ❄ Reporting is open{storm?.event ? ` for the ${storm.event}` : ""}.
            {storm?.until ? ` It closes about a day after the storm.` : ""}
          </p>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {Object.entries(PLOW_STATUSES).map(([k, s]) => (
              <div key={k}>
                <div style={{ ...condensed, fontSize: 24, fontWeight: 800, color: s.color, lineHeight: 1 }}>{counts[k]}</div>
                <div style={{ fontSize: 11.5, color: "#6B6F76", marginTop: 2 }}>{s.short.toLowerCase()}</div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 11.5, color: "#8A8F98", margin: "8px 0 0" }}>
            {error
              ? "Couldn't load the latest reports. Retrying…"
              : `${total === 1 ? "1 street or block" : `${total} streets and blocks`} reported in the last 24 hours${
                  updatedAt ? ` · updated ${timeAgo(now - updatedAt)}` : ""
                }`}
          </p>
        </>
      )}
    </div>
  );
}

// Between storms: no reporting, just a pointer to come back.
const SNOW_LINK = `${CITY.domain ? "https:" : window.location.protocol}//${SITE_HOST}/#snow`;

function NoStorm({ loading, error }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SNOW_LINK);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div style={card}>
      <h2 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
        ❄️ Snow plow reports
      </h2>
      {loading ? (
        <p style={{ fontSize: 13.5, color: "#6B6F76", margin: "6px 0 0" }}>Checking for a storm…</p>
      ) : (
        <>
          <p style={{ fontSize: 15, fontWeight: 700, color: "#17191C", margin: "10px 0 4px" }}>
            {error ? "Couldn't check for a storm right now." : "No storm right now."}
          </p>
          <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "0 0 12px", lineHeight: 1.55 }}>
            When the National Weather Service issues a winter storm alert for {CITY.name}, this page opens so
            neighbors can report which streets are plowed, block by block. It closes about a day after the
            storm ends.
          </p>
          <div style={{ background: "#FFF4D6", borderRadius: 8, padding: "10px 12px" }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: "#17191C", margin: "0 0 2px" }}>📌 Bookmark this for the next storm</p>
            <p style={{ fontSize: 13, color: "#4A4E54", margin: "0 0 8px" }}>
              <a href={SNOW_LINK} style={{ color: "#2B5D8C", fontWeight: 600 }}>{SITE_HOST}/#snow</a> opens straight to this page.
            </p>
            <button
              onClick={copy}
              style={{
                padding: "7px 12px",
                border: "1.5px solid #17191C",
                borderRadius: 6,
                background: "#FFFFFF",
                fontFamily: "inherit",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {copied ? "✓ Link copied" : "Copy link"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function StreetSearch({ reports, onSelect }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => searchStreets(q), [q]);
  const pick = (id) => {
    onSelect(id);
    setQ("");
  };
  return (
    <div style={{ position: "relative" }}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && results[0] && pick(results[0].id)}
        placeholder="Find your street…"
        aria-label="Find your street"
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
            results.map((s) => (
              <button
                key={s.id}
                role="option"
                onClick={() => pick(s.id)}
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
                <span style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                  <span>{s.name}</span>
                  {s.sections.length > 1 && (
                    <span style={{ fontSize: 12, color: "#6B6F76", whiteSpace: "nowrap" }}>{tallyFor(s.id, reports).text.split(" · ")[0]}</span>
                  )}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function SectionPicker({ street, reports, onSelect, onBack }) {
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState(null);
  const sections = street.sections.map((s) => BY_ID[s.id]);

  // Pick the block closest to where the resident is standing.
  const useLocation = () => {
    if (!navigator.geolocation) return setNote("Your browser can't share its location. Pick your block below.");
    setLocating(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const here = [coords.longitude, coords.latitude];
        const [dist, nearest] = sections.map((s) => [distanceTo(here, s), s]).sort((a, b) => a[0] - b[0])[0];
        if (dist > 300) setNote(`You seem to be about ${(dist / 1000).toFixed(1)} km from ${street.name}. Pick your block below.`);
        else onSelect(nearest.id);
      },
      () => {
        setLocating(false);
        setNote("Couldn't get your location. Pick your block below.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div>
      <button onClick={onBack} style={linkButton}>
        ← All streets
      </button>
      <div style={card}>
        <h3 style={{ ...condensed, fontSize: 24, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
          {street.name}
        </h3>
        <p style={{ fontSize: 13, fontWeight: 600, color: "#17191C", margin: "4px 0 0" }}>{tallyFor(street.id, reports).text}</p>
        <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "6px 0 12px", lineHeight: 1.5 }}>
          This street is long, so it's reported one block at a time. Which part can you see?
        </p>
        <button
          onClick={useLocation}
          disabled={locating}
          style={{
            width: "100%",
            padding: "11px 14px",
            marginBottom: 10,
            border: "1.5px solid #17191C",
            borderRadius: 8,
            background: "#17191C",
            color: "#F2B705",
            fontFamily: "inherit",
            fontSize: 14.5,
            fontWeight: 700,
            cursor: locating ? "default" : "pointer",
          }}
        >
          {locating ? "Finding you…" : "📍 Use my location"}
        </button>
        {note && <p style={{ fontSize: 12.5, color: "#8A5A00", margin: "0 0 10px" }}>{note}</p>}
        <SectionLabel>Or pick a block (or tap it on the map)</SectionLabel>
        {sections.map((sec) => {
          const r = reports[sec.id];
          return (
            <button
              key={sec.id}
              onClick={() => onSelect(sec.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                textAlign: "left",
                background: "#FFFFFF",
                border: "1px solid #E4E4DF",
                borderRadius: 8,
                padding: "9px 12px",
                marginBottom: 6,
                fontFamily: "inherit",
                fontSize: 14,
                color: "#17191C",
                cursor: "pointer",
              }}
            >
              <StatusDot status={r?.status} />
              <span style={{ flex: 1 }}>{sec.label}</span>
              <span style={{ ...condensed, fontSize: 13, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: PLOW_STATUSES[r?.status]?.color || "#8A8F98" }}>
                {r ? PLOW_STATUSES[r.status].short : "No reports"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StreetPanel({ street, report, wholeStreet, now, onBack, backLabel, onReported }) {
  const [sending, setSending] = useState(null);
  const [message, setMessage] = useState(null);
  const [, rerender] = useState(0);
  const ago = reportedAgo(street.id);
  const coolingDown = ago < REPORT_COOLDOWN;
  const status = report && PLOW_STATUSES[report.status];
  const total = report ? report.plowed + report.partial + report.not : 0;

  const submit = async (key) => {
    setSending(key);
    setMessage(null);
    try {
      await sendReport(street.id, key);
      track("plow-report", "Plow report");
      setMessage({ ok: true, text: "Thanks! Your report is in." });
      onReported();
    } catch (e) {
      setMessage({ ok: false, text: e.message });
    } finally {
      setSending(null);
      rerender((n) => n + 1);
    }
  };

  return (
    <div>
      <button onClick={onBack} style={linkButton}>
        {backLabel}
      </button>
      <div style={{ ...card, borderLeft: `5px solid ${status?.color || NO_REPORT_COLOR}` }}>
        <h3 style={{ ...condensed, fontSize: 24, fontWeight: 800, textTransform: "uppercase", margin: 0, color: "#17191C", lineHeight: 1.1 }}>
          {street.name}
        </h3>
        {street.label && <p style={{ fontSize: 14, fontWeight: 600, color: "#4A4E54", margin: "3px 0 0" }}>{street.label}</p>}
        {wholeStreet && <p style={{ fontSize: 12, color: "#6B6F76", margin: "2px 0 0" }}>Whole street: {wholeStreet}</p>}
        {status ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
              <StatusDot status={report.status} size={12} />
              <span style={{ ...condensed, fontSize: 19, fontWeight: 700, color: status.color, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {status.label}
              </span>
              <span style={{ fontSize: 12.5, color: "#6B6F76" }}>· {timeAgo(now - report.at)}</span>
            </div>
            <p style={{ fontSize: 12.5, color: "#6B6F76", margin: "4px 0 0" }}>
              {total} report{total === 1 ? "" : "s"} in the last 24 hours
              {total > 1 &&
                ` (${Object.entries(PLOW_STATUSES)
                  .filter(([k]) => report[k])
                  .map(([k, s]) => `${report[k]} ${s.short.toLowerCase()}`)
                  .join(", ")})`}
            </p>
          </>
        ) : (
          <p style={{ fontSize: 13.5, color: "#6B6F76", margin: "8px 0 0" }}>No reports in the last 24 hours.</p>
        )}

        {PLOW_API_URL && (
          <>
            <SectionLabel>
              <span style={{ display: "block", marginTop: 16 }}>What does it look like right now?</span>
            </SectionLabel>
            {message && (
              <p role="status" style={{ fontSize: 13, margin: "0 0 10px", color: message.ok ? "#1F7A5C" : "#C0392B", fontWeight: 600 }}>
                {message.text}
              </p>
            )}
            {coolingDown && !message && (
              <p style={{ fontSize: 12.5, margin: "0 0 10px", color: "#6B6F76" }}>
                You reported this {street.label ? "block" : "street"} {timeAgo(ago)}. You can report it again in{" "}
                {Math.ceil((REPORT_COOLDOWN - ago) / 60)} min.
              </p>
            )}
            <div style={{ display: "grid", gap: 8 }}>
              {Object.entries(PLOW_STATUSES).map(([k, s]) => (
                <button
                  key={k}
                  onClick={() => submit(k)}
                  disabled={!!sending || coolingDown}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 14px",
                    border: `1.5px solid ${s.color}`,
                    borderRadius: 8,
                    background: sending === k ? s.color : "#FFFFFF",
                    color: sending === k ? "#FFFFFF" : "#17191C",
                    fontFamily: "inherit",
                    fontSize: 15,
                    fontWeight: 700,
                    textAlign: "left",
                    cursor: sending || coolingDown ? "default" : "pointer",
                    opacity: coolingDown ? 0.45 : 1,
                  }}
                >
                  <span aria-hidden="true">{s.emoji}</span>
                  {sending === k ? "Sending…" : s.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RecentList({ reports, now, onSelect }) {
  const recent = Object.entries(reports)
    .filter(([id]) => BY_ID[id])
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, 25);
  if (recent.length === 0) {
    return (
      <p style={{ fontSize: 13.5, color: "#6B6F76", lineHeight: 1.5, margin: "4px 0 0" }}>
        No reports in the last 24 hours. Find your street above to add the first one.
      </p>
    );
  }
  return (
    <div>
      <SectionLabel>Latest reports</SectionLabel>
      {recent.map(([id, r]) => (
        <button
          key={id}
          onClick={() => onSelect(id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            width: "100%",
            textAlign: "left",
            background: "#FFFFFF",
            border: "1px solid #E4E4DF",
            borderLeft: `4px solid ${PLOW_STATUSES[r.status].color}`,
            borderRadius: 8,
            padding: "9px 12px",
            marginBottom: 6,
            fontFamily: "inherit",
            cursor: "pointer",
          }}
        >
          <span style={{ flex: 1, minWidth: 0, ...condensed, fontSize: 16.5, fontWeight: 700, textTransform: "uppercase", color: "#17191C" }}>
            {BY_ID[id].name}
            {BY_ID[id].label && (
              <span style={{ display: "block", fontFamily: "'Public Sans', system-ui, sans-serif", fontSize: 12, fontWeight: 500, textTransform: "none", color: "#6B6F76" }}>
                {BY_ID[id].label}
              </span>
            )}
          </span>
          <span style={{ textAlign: "right", flexShrink: 0 }}>
            <span style={{ ...condensed, display: "block", fontSize: 13, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: PLOW_STATUSES[r.status].color }}>
              {PLOW_STATUSES[r.status].short}
            </span>
            <span style={{ display: "block", fontSize: 11.5, color: "#8A8F98" }}>{timeAgo(now - r.at)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export default function PlowTracker() {
  const wide = useWide();
  const [data, setData] = useState({ streets: {}, now: Math.floor(Date.now() / 1000) });
  const [updatedAt, setUpdatedAt] = useState(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState(null); // section id
  const [picking, setPicking] = useState(null); // street id, while choosing a block
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  const load = useCallback(async () => {
    try {
      const d = await fetchReports();
      // Keep only real streets: anyone can send a report for a made-up
      // street id, and those shouldn't count toward the summary.
      const known = Object.fromEntries(Object.entries(d.streets || {}).filter(([id]) => BY_ID[id]));
      setData({ ...d, streets: known });
      setUpdatedAt(Math.floor(Date.now() / 1000));
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  // Refresh every minute while the tab is visible, and right away on return.
  useEffect(() => {
    load();
    const tick = () => {
      setNow(Math.floor(Date.now() / 1000));
      if (document.visibilityState === "visible") load();
    };
    const id = setInterval(tick, REFRESH_MS);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  // Server time can differ from the phone's clock; show ages relative to the
  // server's clock plus time elapsed since the last fetch.
  const serverNow = data.now + Math.max(0, now - (updatedAt || now));
  const section = selected && BY_ID[selected];
  const pickStreet = picking && STREET_BY_ID[picking];

  // From the map: a section id.
  const select = (id) => {
    setSelected(id && BY_ID[id] ? id : null);
    setPicking(null);
  };
  // From search: a street id. Short streets go straight to reporting; long
  // ones ask which block.
  const selectStreet = (id) => {
    const st = STREET_BY_ID[id];
    if (!st) return;
    if (st.sections.length === 1) return select(st.sections[0].id);
    setSelected(null);
    setPicking(id);
  };
  const loaded = updatedAt !== null;
  const open = !!data.storm?.active;
  const sectionStreet = section && STREET_BY_ID[section.street];
  const multi = sectionStreet && sectionStreet.sections.length > 1;

  const panel = section ? (
    <StreetPanel
      key={section.id}
      street={section}
      report={data.streets[section.id]}
      wholeStreet={multi ? tallyFor(section.street, data.streets).text : null}
      now={serverNow}
      backLabel={multi ? `← All of ${section.name}` : "← All streets"}
      onBack={() => (multi ? selectStreet(section.street) : select(null))}
      onReported={load}
    />
  ) : pickStreet ? (
    <SectionPicker street={pickStreet} reports={data.streets} onSelect={select} onBack={() => setPicking(null)} />
  ) : (
    <RecentList reports={data.streets} now={serverNow} onSelect={select} />
  );

  const mapHeight = wide ? PANEL_HEIGHT : "50vh";
  const map = (
    <MapErrorBoundary
      height={mapHeight}
      message={open ? "The map couldn't load. Street search still works." : "The map couldn't load."}
    >
      <Suspense fallback={<MapPlaceholder height={mapHeight}>Loading map…</MapPlaceholder>}>
        <PlowMap
          sections={SECTIONS}
          reports={data.streets}
          selected={selected}
          focusStreet={picking}
          onSelect={open ? select : () => {}}
          height={mapHeight}
        />
      </Suspense>
    </MapErrorBoundary>
  );

  const finePrint = (
    <p style={{ fontSize: 11.5, color: "#8A8F98", lineHeight: 1.5, margin: "14px 0 0" }}>
      Reports come from residents, not the {CITY.government}, and clear after 24 hours. For an
      emergency, call 911.
    </p>
  );

  // No storm (or no answer yet): the bookmark card instead of search and reporting.
  // An empty PLOW_API_URL keeps the old "isn't live yet" summary.
  const closed = PLOW_API_URL && !open;
  const top = closed ? (
    <NoStorm loading={!loaded && !error} error={error && !loaded} />
  ) : (
    <>
      <Summary reports={data.streets} storm={data.storm} now={serverNow} updatedAt={updatedAt} error={error} />
      <div style={{ margin: "12px 0" }}>
        <StreetSearch reports={data.streets} onSelect={selectStreet} />
      </div>
    </>
  );
  const body = closed ? null : panel;

  if (!wide) {
    return (
      <>
        {top}
        <div style={{ marginBottom: 12 }}>{map}</div>
        {body}
        {finePrint}
      </>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 380px", gap: 16, alignItems: "start" }}>
      <div style={{ position: "sticky", top: 16 }}>{map}</div>
      <div style={{ maxHeight: PANEL_HEIGHT, overflowY: "auto", paddingRight: 4 }}>
        {top}
        {body}
        {finePrint}
      </div>
    </div>
  );
}
