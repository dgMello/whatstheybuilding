import { useState } from "react";
import { PHASE_COLORS, projectLinks } from "../data/projects.js";
import { Badge, CONTACT_EMAIL, PhaseRoad, SectionLabel, condensed, track } from "./shared.jsx";

export default function ProjectCard({ p, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const isState = p.agency === "MassDOT";
  const links = projectLinks(p);
  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid #E4E4DF",
        borderLeft: `4px solid ${PHASE_COLORS[p.phase]}`,
        borderRadius: 8,
        padding: "16px 16px 14px",
        marginBottom: 12,
      }}
    >
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <Badge color={isState ? "#2B5D8C" : "#5A4A00"} bg={isState ? "#E3EDF6" : "#FBF3D2"}>
          {p.agency}
        </Badge>
        <Badge color="#4A4E54" bg="#EFEFEA">
          {p.category}
        </Badge>
      </div>
      <h3
        style={{
          ...condensed,
          fontSize: 22,
          fontWeight: 700,
          lineHeight: 1.1,
          margin: "0 0 4px",
          color: "#17191C",
          textTransform: "uppercase",
          letterSpacing: "0.01em",
        }}
      >
        {p.name}
      </h3>
      <p style={{ margin: "0 0 2px", fontSize: 13, color: "#6B6F76" }}>
        📍 {p.location}
      </p>
      <p style={{ margin: "8px 0 0", fontSize: 14.5, lineHeight: 1.5, color: "#33363B" }}>{p.plain}</p>
      <PhaseRoad phase={p.phase} />
      {open && (
        <div style={{ marginTop: 12, borderTop: "1px dashed #D8D8D2", paddingTop: 10 }}>
          <SectionLabel>Latest updates</SectionLabel>
          {p.updates.map((u, i) => (
            <div key={i} style={{ display: "flex", gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#E8630A", minWidth: 74 }}>{u.date}</span>
              <span style={{ fontSize: 13.5, color: "#33363B", lineHeight: 1.4 }}>{u.text}</span>
            </div>
          ))}
          <p style={{ fontSize: 12.5, color: "#6B6F76", margin: "8px 0 0" }}>
            <strong>Funded by:</strong> {p.funding}
          </p>
          {links.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <SectionLabel>Learn more</SectionLabel>
              {links.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "block", fontSize: 13.5, color: "#2B5D8C", lineHeight: 1.4, marginBottom: 4 }}
                >
                  {l.label} ↗
                </a>
              ))}
            </div>
          )}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Correction: ${p.name}`)}`}
            style={{ display: "inline-block", marginTop: 10, fontSize: 12.5, color: "#6B6F76" }}
          >
            Spot something wrong or out of date? Report a correction
          </a>
        </div>
      )}
      <button
        onClick={() => {
          if (!open) track(`project-${p.id}`, p.name);
          setOpen(!open);
        }}
        style={{
          ...condensed,
          width: "100%",
          marginTop: 12,
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          padding: "8px 0",
          background: "#FAFAF8",
          border: "1px solid #D8D8D2",
          borderRadius: 5,
          color: "#33363B",
          cursor: "pointer",
        }}
      >
        {open ? "Hide details" : "Details, updates & links"}
      </button>
    </div>
  );
}
