import { PROJECTS } from "../data/projects.js";
import { CONTACT_EMAIL, SectionLabel, condensed } from "./shared.jsx";
import { CITY } from "../city.config.js";

// Project updates, newest first. Projects passes its filtered list; Home shows
// only the newest few (`limit`) under its own heading (`label`).
export function UpdatesFeed({ onJump, projects = PROJECTS, limit, label = "All project updates, newest first" }) {
  const feed = projects
    .flatMap((p) => p.updates.map((u) => ({ ...u, project: p })))
    .sort((a, b) => b.sort - a.sort)
    .slice(0, limit);
  return (
    <div>
      {label && <SectionLabel>{label}</SectionLabel>}
      {feed.map((u, i) => (
        <div
          key={i}
          style={{
            background: "#FFFFFF",
            border: "1px solid #E4E4DF",
            borderRadius: 8,
            padding: "12px 14px",
            marginBottom: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 3 }}>
            <span style={{ ...condensed, fontSize: 15, fontWeight: 700, textTransform: "uppercase", color: "#17191C" }}>
              {u.project.name}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#E8630A", whiteSpace: "nowrap" }}>{u.date}</span>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: "#33363B", lineHeight: 1.45 }}>{u.text}</p>
          <button
            onClick={() => onJump(u.project.id)}
            style={{
              ...condensed,
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              marginTop: 8,
              padding: "4px 10px",
              background: "#FAFAF8",
              border: "1px solid #D8D8D2",
              borderRadius: 4,
              color: "#2B5D8C",
              cursor: "pointer",
            }}
          >
            View project →
          </button>
        </div>
      ))}
    </div>
  );
}

export function AboutTab() {
  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid #E4E4DF",
        borderRadius: 8,
        padding: "16px 16px 14px",
        marginBottom: 12,
      }}
    >
      <h3 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: "0 0 8px", color: "#17191C" }}>
        Why {CITY.siteName} exists
      </h3>
      <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "#33363B", margin: "0 0 10px" }}>
        {CITY.name} spends millions every year on roads, water, parks, and bridges — but finding out
        what's happening means digging through 90-page capital plan PDFs, council agendas, and
        scattered news posts. {CITY.siteName} pulls it all into one place, in plain language, so
        you can see what's being built, who's paying for it, and when it'll be done.
      </p>
      <SectionLabel>Where the data comes from</SectionLabel>
      <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
        {CITY.dataSources}. Updated weekly from public sources, with every change reviewed by a person before it goes live. Each project links to its original sources.
      </p>
      <SectionLabel>A note on accuracy</SectionLabel>
      <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
        We work hard to keep this site accurate and up to date, but we can't guarantee every
        detail. Schedules shift, plans change, news reports sometimes get ahead of official
        decisions, and many map pins are approximate. Before relying on anything here, check the
        project's linked sources or contact the {CITY.government} for official information.
      </p>
      <SectionLabel>Privacy</SectionLabel>
      {CITY.goatcounter && (
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
          We count visits with GoatCounter to see how many people use the site and which projects,
          parks and streets they look at. It uses no cookies and collects no personal information: no names, no
          accounts, no tracking across other websites.
        </p>
      )}
      {CITY.features.snow && (
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
          Snow plow reports are anonymous: we store only the street, the status, and the time, and
          delete each report after 24 hours. To stop spam, the server briefly keeps a scrambled,
          one-way code made from your internet address (never the address itself) and deletes it
          within two hours.
        </p>
      )}
      {CITY.features.sidewalks && (
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
          When you check a walk on the Sidewalks page, your start and end points (an address you type, a spot you
          tap, or your location if you choose to share it) go to Mapbox, our map provider, to find the route and
          look up addresses. {CITY.siteName} doesn't store them or count where you walk, only that a walk was checked.
        </p>
      )}
      {CITY.features.watershed && (
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: "0 0 14px" }}>
          An address you type on the Watershed page goes to Mapbox to be looked up. {CITY.siteName} doesn't store it
          or count which places you check, only that one was checked.
        </p>
      )}
      <SectionLabel>Contact</SectionLabel>
      <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: 0 }}>
        Spot a mistake, or know about a project we're missing? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#2B5D8C" }}>
          {CONTACT_EMAIL}
        </a>
        . We read everything, but may not be able to reply to every message. For official
        information or anything urgent, contact the {CITY.government} directly.
      </p>
    </div>
  );
}
