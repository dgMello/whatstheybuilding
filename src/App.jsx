import { useState } from "react";
import { PROJECTS, CATEGORIES } from "./data/projects.js";
import { condensed } from "./components/shared.jsx";
import ProjectCard from "./components/ProjectCard.jsx";
import MapView from "./components/MapView.jsx";
import { EmailModal, UpdatesFeed, AboutTab } from "./components/panels.jsx";
import { subscribeEmail } from "./lib/api.js";
// import { fetchProjects } from "./lib/api.js"; // ← wire before launch (Airtable)

export default function App() {
  const [tab, setTab] = useState("projects");
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [watched, setWatched] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [view, setView] = useState("list");
  const [selected, setSelected] = useState(null);
  const [email, setEmail] = useState(null);
  const [pendingWatch, setPendingWatch] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const toggleWatch = (id) => {
    if (watched.has(id)) {
      const next = new Set(watched);
      next.delete(id);
      setWatched(next);
      showToast("Stopped watching");
      return;
    }
    if (!email) {
      setPendingWatch(id);
      return;
    }
    const next = new Set(watched);
    next.add(id);
    setWatched(next);
    showToast("You'll get email updates on this project");
    const projectName = PROJECTS.find((p) => p.id === id)?.name;
    subscribeEmail(email, projectName).catch((err) => console.error("Subscribe failed:", err));
  };

  const saveEmail = (addr) => {
    setEmail(addr);
    const next = new Set(watched);
    next.add(pendingWatch);
    setWatched(next);
    const projectName = PROJECTS.find((p) => p.id === pendingWatch)?.name;
    setPendingWatch(null);
    showToast(`Updates will go to ${addr}`);
    subscribeEmail(addr, projectName).catch((err) => console.error("Subscribe failed:", err));
  };

  const jumpToProject = (id) => {
    setTab("projects");
    setView("map");
    setSelected(id);
    setCat("All");
    setQuery("");
  };

  const filtered = PROJECTS.filter(
    (p) =>
      (cat === "All" || p.category === cat) &&
      (query === "" || (p.name + p.location + p.plain).toLowerCase().includes(query.toLowerCase()))
  );

  const active = PROJECTS.filter((p) => p.phase === 2).length;

  const TABS = [
    ["projects", "Projects"],
    ["updates", "Updates"],
    ["about", "About"],
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#F2F2ED", fontFamily: "'Public Sans', system-ui, sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        button:focus-visible, input:focus-visible, textarea:focus-visible { outline: 2px solid #E8630A; outline-offset: 2px; }
      `}</style>

      <header style={{ background: "#17191C", padding: "22px 18px 0", borderBottom: "5px solid #E8630A" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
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
                Woburn Works
              </h1>
              <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#B9BDC2" }}>
                Every public project in Woburn, MA — all in one place
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 18, marginTop: 16 }}>
            {[
              [PROJECTS.length, "tracked projects"],
              [active, "under construction"],
              ["$92.8M", "5-year capital plan"],
            ].map(([num, label]) => (
              <div key={label}>
                <div style={{ ...condensed, fontSize: 24, fontWeight: 800, color: "#F2B705", lineHeight: 1 }}>{num}</div>
                <div style={{ fontSize: 11.5, color: "#B9BDC2", marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>

          <nav style={{ display: "flex", gap: 4, marginTop: 16 }}>
            {TABS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                style={{
                  ...condensed,
                  fontSize: 15.5,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  padding: "9px 16px",
                  border: "none",
                  borderRadius: "6px 6px 0 0",
                  background: tab === key ? "#F2F2ED" : "transparent",
                  color: tab === key ? "#17191C" : "#B9BDC2",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 640, margin: "0 auto", padding: "16px 14px 40px" }}>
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
              {["list", "map"].map((v) => (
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
                  {v === "list" ? "☰ List" : "◆ Map"}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 20px", color: "#6B6F76", fontSize: 14.5 }}>
                No projects match that search. Try a street name like “New Boston” or a keyword like “water.”
              </div>
            ) : view === "map" ? (
              <>
                <MapView projects={filtered} selected={selected} onSelect={setSelected} />
                {selected && filtered.find((p) => p.id === selected) ? (
                  <ProjectCard
                    p={filtered.find((p) => p.id === selected)}
                    watched={watched.has(selected)}
                    onWatch={toggleWatch}
                  />
                ) : (
                  <p style={{ textAlign: "center", fontSize: 13.5, color: "#6B6F76", margin: "4px 0 0" }}>
                    Tap a diamond to see that project's status and updates.
                  </p>
                )}
              </>
            ) : (
              filtered.map((p) => (
                <ProjectCard key={p.id} p={p} watched={watched.has(p.id)} onWatch={toggleWatch} />
              ))
            )}
          </>
        )}

        {tab === "updates" && <UpdatesFeed onJump={jumpToProject} />}

        {tab === "about" && <AboutTab onFeedback={() => showToast("Thanks — we'll look into it!")} />}

        <p style={{ fontSize: 11.5, color: "#8A8F98", textAlign: "center", marginTop: 20, lineHeight: 1.5 }}>
          Woburn Works · woburnworks.com · Data compiled from public City of Woburn and MassDOT
          sources. Not affiliated with the City of Woburn.
        </p>
      </main>

      {pendingWatch && (
        <EmailModal
          projectName={PROJECTS.find((p) => p.id === pendingWatch)?.name}
          onSave={saveEmail}
          onClose={() => setPendingWatch(null)}
        />
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 22,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#17191C",
            color: "#FAFAF8",
            fontSize: 14,
            padding: "10px 18px",
            borderRadius: 999,
            border: "1.5px solid #E8630A",
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
            zIndex: 200,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
