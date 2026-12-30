import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { PROJECTS, CATEGORIES, LAST_REVIEWED, STALE_AFTER_DAYS } from "./data/projects.js";
import { CONTACT_EMAIL, condensed, track } from "./components/shared.jsx";
import ProjectCard from "./components/ProjectCard.jsx";
import MapExplorer from "./components/MapExplorer.jsx";
import { UpdatesFeed, AboutTab } from "./components/panels.jsx";
import HomeTab from "./components/HomeTab.jsx";
import { useStorm } from "./components/useStorm.js";
import { PARKS } from "./data/parks.js";
import SIDEWALK_TOTALS from "./data/sidewalk-totals.json";
import { BASINS, fmtShare } from "./data/watershed.js";
import { CITY, FEATURE_NOUNS, GOV_SHORT, PLACE, joinList } from "./city.config.js";

// Parse "YYYY-MM-DD" as a local date (new Date("YYYY-MM-DD") is UTC midnight,
// which shows as the previous day in US time zones).
const [ry, rm, rd] = LAST_REVIEWED.split("-").map(Number);
const reviewedDate = new Date(ry, rm - 1, rd);
const reviewedLabel = reviewedDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
// The Watershed tab also waits for its data (npm run watershed).
const features = { ...CITY.features, watershed: !!CITY.features.watershed && BASINS.length > 0 };

// The plow tracker (and its street list) loads only when someone opens the tab.
const PlowTracker = lazy(() => import("./components/PlowTracker.jsx"));
const ParksTab = lazy(() => import("./components/ParksTab.jsx"));
const SidewalksTab = lazy(() => import("./components/SidewalksTab.jsx"));
const WatershedTab = lazy(() => import("./components/WatershedTab.jsx"));

// Each tab has a link (Home has none): <domain>/#snow opens the Snow
// tab, so it can be bookmarked for the next storm. #updates is the Projects
// tab's Updates view (it used to be its own tab, so old links keep working).
const TAB_HASHES = { projects: "projects", updates: "projects", parks: "parks", sidewalks: "sidewalks", watershed: "watershed", snow: "plow", about: "about" };
const hashName = () => window.location.hash.slice(1);
// Tabs for features turned off in city.config.js don't exist.
const TAB_ON = { home: true, projects: true, parks: features.parks, sidewalks: features.sidewalks, watershed: features.watershed, plow: features.snow, about: true };
const tabFromHash = () => {
  const t = TAB_HASHES[hashName()];
  return t && TAB_ON[t] ? t : "home";
};

const parkCount = (test) => PARKS.filter(test).length;
const PARK_STATS = {
  parks: PARKS.length,
  playgrounds: parkCount((p) => p.amenities.includes("playground")),
  splashPads: parkCount((p) => p.amenities.includes("splash pad")),
  trails: parkCount((p) => p.amenities.includes("trails")),
};

export default function App() {
  const [tab, setTab] = useState(tabFromHash);
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [view, setView] = useState(() => (hashName() === "updates" ? "updates" : "map"));
  const storm = useStorm();

  // Keep the URL's #link in step with the tab (replaceState: no history spam,
  // and it doesn't fire hashchange).
  useEffect(() => {
    const hash = tab === "home" ? "" : tab === "plow" ? "snow" : tab === "projects" && view === "updates" ? "updates" : tab;
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", hash ? `#${hash}` : pathname + search);
  }, [tab, view]);
  // Following a #link while the page is already open.
  useEffect(() => {
    const onHash = () => {
      setTab(tabFromHash());
      if (hashName() === "updates") setView("updates");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (t, v) => {
    setTab(t);
    if (v) setView(v);
    window.scrollTo(0, 0);
  };
  const [selected, setSelected] = useState(null);

  // Count which projects people open on the map (anonymous; see About > Privacy).
  useEffect(() => {
    const p = selected && PROJECTS.find((x) => x.id === selected);
    if (p) track(`project-${p.id}`, p.name);
  }, [selected]);

  const jumpToProject = (id) => {
    setTab("projects");
    setView("map");
    setSelected(id);
    setCat("All");
    setQuery("");
  };

  // Memoized so the map only re-frames when the filters actually change.
  const filtered = useMemo(
    () =>
      PROJECTS.filter(
        (p) =>
          (cat === "All" || p.category === cat) &&
          (query === "" || (p.name + p.location + p.plain).toLowerCase().includes(query.toLowerCase()))
      ),
    [cat, query]
  );

  // The map view gets a wider layout so the map and sidebar fit side by side.
  const width = (tab === "projects" && view === "map") || tab === "plow" || tab === "parks" || tab === "sidewalks" || tab === "watershed" || tab === "home" ? 1180 : 640;

  const active = PROJECTS.filter((p) => p.phase === 2).length;
  const complete = PROJECTS.filter((p) => p.phase === 3).length;
  // Computed at render time, so the warning appears on its own once the data
  // ages past STALE_AFTER_DAYS, with no rebuild or deploy needed.
  const stale = (Date.now() - reviewedDate.getTime()) / 86400000 > STALE_AFTER_DAYS;

  const TABS = [
    ["home", "Home"],
    ["projects", "Projects"],
    ["parks", "Parks"],
    ["sidewalks", "Sidewalks"],
    ["watershed", "Watershed"],
    ["plow", "❄ Snow"],
    ["about", "About"],
  ].filter(([key]) => TAB_ON[key]);
  const stormOpen = !!storm?.active;

  // Each tab's own header intro: one line saying what the page is, its count
  // (if any), and whether the project review date applies. Breakdowns live on
  // the Home cards.
  const projectCount = [PROJECTS.length, "projects"];
  const parkTotal = [PARK_STATS.parks, "parks & open spaces"];
  const noSidewalk = [SIDEWALK_TOTALS.none, "miles of street with no sidewalk"];
  const TAB_INTRO = {
    home: {
      text: joinList(
        [
          "What's being built",
          features.parks && "where to play",
          features.sidewalks && "which streets have sidewalks",
          features.snow && "during storms, which are plowed",
        ].filter(Boolean),
        true
      ),
      stats: [projectCount, features.parks && parkTotal, features.sidewalks && noSidewalk].filter(Boolean),
      reviewed: true,
    },
    projects: {
      text: `Every public works project in ${CITY.name}: roads, water and sewer, parks and climate, in plain English`,
      stats: [projectCount],
      reviewed: true,
    },
    parks: {
      text: `Every park, playground, field and conservation area in ${CITY.name}`,
      stats: [parkTotal],
    },
    sidewalks: {
      text: `Which ${CITY.name} streets have sidewalks on both sides, one side, or none`,
      stats: [noSidewalk],
    },
    watershed: {
      text: `Where the rain that falls on ${CITY.name} goes`,
      stats: BASINS.length ? [[fmtShare(BASINS[0].percent), `drains to the ${BASINS[0].name}`]] : [],
    },
    plow: {
      text: "Neighbors report which streets are plowed, block by block, during winter storms",
      stats: storm ? [stormOpen ? ["Live", "reporting is open now"] : ["No storm", "reporting opens during winter storms"]] : [],
    },
    about: { text: "Why this site exists, where the data comes from, and how to reach us", stats: [] },
  };
  const intro = TAB_INTRO[tab];

  return (
    <div style={{ minHeight: "100vh", background: "#F2F2ED", fontFamily: "'Public Sans', system-ui, sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        button:focus-visible, input:focus-visible, a:focus-visible { outline: 2px solid #E8630A; outline-offset: 2px; }
      `}</style>

      {stormOpen && tab !== "plow" && (
        <button
          onClick={() => go("plow")}
          style={{
            display: "block",
            width: "100%",
            background: "#F2B705",
            border: "none",
            borderBottom: "2px solid #17191C",
            padding: "11px 18px",
            fontFamily: "inherit",
            color: "#17191C",
            cursor: "pointer",
          }}
        >
          <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "2px 10px", maxWidth: width, margin: "0 auto", textAlign: "left" }}>
            <span style={{ ...condensed, fontSize: 19, fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              ❄ {storm.event || "Snow storm"}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Is your street plowed? Neighbors are reporting now.</span>
            <span style={{ fontSize: 14, fontWeight: 800, textDecoration: "underline" }}>Check or report your street →</span>
          </span>
        </button>
      )}
      <header style={{ background: "#17191C", padding: "22px 18px 0", borderBottom: "5px solid #E8630A" }}>
        <div style={{ maxWidth: width, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                background: "#E8630A",
                transform: "rotate(45deg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 4,
                flexShrink: 0,
              }}
            >
              <span style={{ transform: "rotate(-45deg)", fontSize: 17 }}>🚧</span>
            </div>
            <div>
              <h1
                style={{
                  ...condensed,
                  fontSize: 30,
                  fontWeight: 800,
                  letterSpacing: "0.04em",
                  color: "#FAFAF8",
                  margin: 0,
                  lineHeight: 1,
                  textTransform: "uppercase",
                }}
              >
                {CITY.siteName}
              </h1>
              <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#B9BDC2" }}>
                {FEATURE_NOUNS[0].toUpperCase() + FEATURE_NOUNS.slice(1)} in {PLACE}, all in one place
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "#8A8F98" }}>
                An independent site, not run by the {CITY.government}
              </p>
            </div>
          </div>

          <p style={{ margin: "16px 0 0", fontSize: 14.5, fontWeight: 600, color: "#FAFAF8", lineHeight: 1.4, maxWidth: 640 }}>
            {intro.text}
          </p>
          {intro.stats.length > 0 && (
            <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
              {intro.stats.map(([num, label]) => (
                <div key={label}>
                  <div style={{ ...condensed, fontSize: 24, fontWeight: 800, color: "#F2B705", lineHeight: 1 }}>{num}</div>
                  <div style={{ fontSize: 11.5, color: "#B9BDC2", marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          )}
          {intro.reviewed && (
            <p style={{ margin: "10px 0 0", fontSize: 11.5, color: stale ? "#F2B705" : "#8A8F98" }}>
              Project data last reviewed {reviewedLabel}
            </p>
          )}

          {/* Wraps onto a second row on very narrow phones, so no tab (About is
              last) ends up hidden off-screen behind a sideways scroll. */}
          <nav style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 16 }}>
            {TABS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => go(key)}
                style={{
                  ...condensed,
                  // Shrinks a little on phones so all the tabs fit on one row.
                  fontSize: "clamp(13px, 3.6vw, 15.5px)",
                  fontWeight: 700,
                  letterSpacing: "clamp(0.04em, 0.6vw, 0.08em)",
                  textTransform: "uppercase",
                  padding: "9px clamp(6px, 1.8vw, 16px)",
                  whiteSpace: "nowrap",
                  border: "none",
                  borderRadius: "6px 6px 0 0",
                  // During a storm the Snow tab lights up so it can't be missed.
                  background: tab === key ? "#F2F2ED" : key === "plow" && stormOpen ? "#F2B705" : "transparent",
                  color: tab === key || (key === "plow" && stormOpen) ? "#17191C" : "#B9BDC2",
                  cursor: "pointer",
                }}
              >
                {label}
                {key === "plow" && stormOpen && " · Live"}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: width, margin: "0 auto", padding: "16px 14px 40px" }}>
        {stale && (
          <div
            role="status"
            style={{
              background: "#FFF4D6",
              border: "1px solid #F2B705",
              borderLeft: "4px solid #E8630A",
              borderRadius: 8,
              padding: "10px 14px",
              marginBottom: 14,
              fontSize: 13.5,
              lineHeight: 1.5,
              color: "#33363B",
            }}
          >
            <strong>Heads up:</strong> this site hasn't been updated since {reviewedLabel}, so some
            project information may be out of date. For current status, check
            {CITY.projectsPageUrl ? (
              <>
                {" "}the{" "}
                <a href={CITY.projectsPageUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#2B5D8C" }}>
                  {CITY.government}'s construction projects page
                </a>
                .
              </>
            ) : (
              <> with the {CITY.government}.</>
            )}
          </div>
        )}
        {tab === "home" && (
          <HomeTab
            stats={{ projects: PROJECTS.length, underConstruction: active, complete, ...PARK_STATS }}
            storm={storm}
            features={features}
            onGo={go}
            onJump={jumpToProject}
          />
        )}

        {tab === "projects" && (
          <>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by street, project, or keyword…"
              style={{
                width: "100%",
                padding: "11px 14px",
                fontSize: 15,
                border: "1px solid #D8D8D2",
                borderRadius: 6,
                background: "#FFFFFF",
                marginBottom: 12,
                fontFamily: "inherit",
              }}
            />

            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 10 }}>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  style={{
                    ...condensed,
                    fontSize: 14.5,
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    padding: "7px 14px",
                    borderRadius: 999,
                    border: cat === c ? "1.5px solid #17191C" : "1.5px solid #D8D8D2",
                    background: cat === c ? "#17191C" : "#FFFFFF",
                    color: cat === c ? "#F2B705" : "#4A4E54",
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  {c}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", background: "#E4E4DF", borderRadius: 8, padding: 3, marginBottom: 12 }}>
              {[
                ["map", "◆ Map"],
                ["list", "☰ List"],
                ["updates", "↻ Updates"],
              ].map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  style={{
                    ...condensed,
                    flex: 1,
                    fontSize: 15,
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    padding: "8px 0",
                    border: "none",
                    borderRadius: 6,
                    background: view === v ? "#17191C" : "transparent",
                    color: view === v ? "#F2B705" : "#4A4E54",
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 20px", color: "#6B6F76", fontSize: 14.5 }}>
                No projects match that search. Try a street name like “New Boston” or a keyword like “water.”
              </div>
            ) : view === "map" ? (
              <MapExplorer projects={filtered} selected={selected} onSelect={setSelected} />
            ) : view === "updates" ? (
              <UpdatesFeed
                projects={filtered}
                onJump={jumpToProject}
                label={filtered.length === PROJECTS.length ? undefined : "Updates for the projects shown, newest first"}
              />
            ) : (
              filtered.map((p) => <ProjectCard key={p.id} p={p} />)
            )}
          </>
        )}

        {tab === "plow" && (
          <Suspense fallback={<p style={{ fontSize: 14, color: "#6B6F76" }}>Loading…</p>}>
            <PlowTracker />
          </Suspense>
        )}

        {tab === "parks" && (
          <Suspense fallback={<p style={{ fontSize: 14, color: "#6B6F76" }}>Loading…</p>}>
            <ParksTab onJumpProject={jumpToProject} />
          </Suspense>
        )}

        {tab === "sidewalks" && (
          <Suspense fallback={<p style={{ fontSize: 14, color: "#6B6F76" }}>Loading…</p>}>
            <SidewalksTab />
          </Suspense>
        )}

        {tab === "watershed" && (
          <Suspense fallback={<p style={{ fontSize: 14, color: "#6B6F76" }}>Loading…</p>}>
            <WatershedTab onJumpProject={jumpToProject} />
          </Suspense>
        )}

        {tab === "about" && <AboutTab />}

        <p style={{ fontSize: 11.5, color: "#8A8F98", textAlign: "center", marginTop: 20, lineHeight: 1.5 }}>
          {CITY.siteName} · {CITY.domain ? `${CITY.domain} · ` : ""}Data compiled from public {CITY.government}
          {CITY.massdotTownId ? ", MassDOT, and" : " and"} news sources. We do our best to keep it accurate, but can't
          guarantee it — check the linked sources or the {GOV_SHORT} for official information. Not affiliated with the{" "}
          {CITY.government}.
          <br />
          Corrections or tips:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#6B6F76" }}>
            {CONTACT_EMAIL}
          </a>
        </p>
      </main>

    </div>
  );
}
