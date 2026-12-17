import { PHASES, PHASE_COLORS } from "../data/projects.js";

export const condensed = { fontFamily: "'Barlow Condensed', sans-serif" };

import { CITY } from "../city.config.js";

// Public contact address (set in city.config.js; Woburn's is forwarded by
// ImprovMX, see infra/template.yaml).
export const CONTACT_EMAIL = CITY.contactEmail;

// The site's address for "bookmark this" links: the configured domain, or
// wherever the site is running until one is set.
export const SITE_HOST = CITY.domain || window.location.host;

// Count an anonymous GoatCounter event (e.g. which project someone opened).
// No-op if the script hasn't loaded or is blocked, and on localhost.
export function track(path, title) {
  window.goatcounter?.count?.({ path, title, event: true });
}

export function Badge({ children, color, bg }) {
  return (
    <span
      style={{
        ...condensed,
        fontSize: 12.5,
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color,
        background: bg,
        padding: "3px 8px",
        borderRadius: 3,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function SectionLabel({ children }) {
  return (
    <p
      style={{
        ...condensed,
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "#6B6F76",
        margin: "0 0 6px",
      }}
    >
      {children}
    </p>
  );
}

export function PhaseRoad({ phase }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ position: "relative", height: 22, background: "#26282C", borderRadius: 4, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            right: 0,
            height: 0,
            borderTop: "2px dashed #F2B705",
            transform: "translateY(-50%)",
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            bottom: 0,
            width: `${((phase + 0.5) / PHASES.length) * 100}%`,
            background: "rgba(232,99,10,0.28)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${((phase + 0.5) / PHASES.length) * 100}%`,
            width: 13,
            height: 13,
            background: "#E8630A",
            border: "2px solid #FAFAF8",
            transform: "translate(-50%, -50%) rotate(45deg)",
            boxShadow: "0 0 0 2px rgba(232,99,10,0.35)",
          }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 5 }}>
        {PHASES.map((p, i) => (
          <span
            key={p}
            style={{
              ...condensed,
              fontSize: 12,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              fontWeight: i === phase ? 700 : 500,
              color: i === phase ? PHASE_COLORS[i] : "#9AA0A6",
            }}
          >
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}
