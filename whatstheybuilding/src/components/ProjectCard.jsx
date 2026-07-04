import { useState } from "react";
import { PHASE_COLORS } from "../data/projects.js";
import { Badge, PhaseRoad, SectionLabel, condensed } from "./shared.jsx";

export default function ProjectCard({ p, watched, onWatch }) {
  const [open, setOpen] = useState(false);
  const isState = p.agency === "MassDOT";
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
        📍 {p.location} &nbsp;·&nbsp; 💰 {p.cost}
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
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button
          onClick={() => setOpen(!open)}
          style={{
            ...condensed,
            flex: 1,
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
          {open ? "Hide details" : "Details & updates"}
        </button>
        <button
          onClick={() => onWatch(p.id)}
          style={{
            ...condensed,
            flex: 1,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            padding: "8px 0",
            background: watched ? "#1F7A5C" : "#E8630A",
            border: "none",
            borderRadius: 5,
            color: "#FFFFFF",
            cursor: "pointer",
          }}
        >
          {watched ? "✓ Watching" : "🔔 Watch project"}
        </button>
      </div>
    </div>
  );
}
