import { useState } from "react";
import { PROJECTS } from "../data/projects.js";
import { SectionLabel, condensed } from "./shared.jsx";

export function EmailModal({ projectName, onSave, onClose }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const submit = () => {
    if (!email.includes("@") || !email.includes(".")) {
      setError("Enter a valid email address to get updates.");
      return;
    }
    onSave(email);
  };
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(23,25,28,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#FFFFFF",
          borderRadius: 10,
          borderTop: "5px solid #E8630A",
          padding: "22px 20px",
          width: "100%",
          maxWidth: 400,
        }}
      >
        <h3 style={{ ...condensed, fontSize: 22, fontWeight: 800, textTransform: "uppercase", margin: "0 0 6px", color: "#17191C" }}>
          Get updates by email
        </h3>
        <p style={{ fontSize: 14, color: "#4A4E54", margin: "0 0 14px", lineHeight: 1.5 }}>
          We'll email you when <strong>{projectName}</strong> changes status or has news — nothing else, no spam.
        </p>
        <input
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          placeholder="you@example.com"
          type="email"
          style={{
            width: "100%",
            padding: "11px 14px",
            fontSize: 15,
            border: error ? "1.5px solid #C0392B" : "1px solid #D8D8D2",
            borderRadius: 6,
            fontFamily: "inherit",
            marginBottom: error ? 4 : 12,
          }}
        />
        {error && <p style={{ fontSize: 12.5, color: "#C0392B", margin: "0 0 10px" }}>{error}</p>}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={onClose}
            style={{
              ...condensed,
              flex: 1,
              fontSize: 14.5,
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              padding: "10px 0",
              background: "#FAFAF8",
              border: "1px solid #D8D8D2",
              borderRadius: 5,
              color: "#33363B",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={submit}
            style={{
              ...condensed,
              flex: 1,
              fontSize: 14.5,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              padding: "10px 0",
              background: "#E8630A",
              border: "none",
              borderRadius: 5,
              color: "#FFFFFF",
              cursor: "pointer",
            }}
          >
            Start watching
          </button>
        </div>
      </div>
    </div>
  );
}

export function UpdatesFeed({ onJump }) {
  const feed = PROJECTS.flatMap((p) => p.updates.map((u) => ({ ...u, project: p }))).sort(
    (a, b) => b.sort - a.sort
  );
  return (
    <div>
      <SectionLabel>All project updates, newest first</SectionLabel>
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

export function AboutTab({ onFeedback }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const inputStyle = {
    width: "100%",
    padding: "10px 13px",
    fontSize: 14.5,
    border: "1px solid #D8D8D2",
    borderRadius: 6,
    fontFamily: "inherit",
    marginBottom: 10,
  };
  return (
    <div>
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
          Why Woburn Works exists
        </h3>
        <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "#33363B", margin: "0 0 10px" }}>
          Woburn spends millions every year on roads, water, parks, and bridges — but finding out
          what's happening means digging through 90-page capital plan PDFs, council agendas, and
          scattered news posts. Woburn Works pulls it all into one place, translated into plain
          English, so you can see what's being built, what it costs, and when it'll be done.
        </p>
        <SectionLabel>Where the data comes from</SectionLabel>
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#4A4E54", margin: 0 }}>
          City of Woburn engineering department project listings · FY24–FY28 Capital Improvement
          Plan · FY27 capital budget · MassDOT project database · City Council records and local
          news. Updated weekly by a human, not a bot.
        </p>
      </div>

      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E4E4DF",
          borderRadius: 8,
          padding: "16px 16px 14px",
        }}
      >
        <h3 style={{ ...condensed, fontSize: 20, fontWeight: 800, textTransform: "uppercase", margin: "0 0 6px", color: "#17191C" }}>
          Know about a project we're missing?
        </h3>
        <p style={{ fontSize: 13.5, color: "#4A4E54", margin: "0 0 12px", lineHeight: 1.5 }}>
          Torn-up street with no explanation? Rumored project? Tell us and we'll track it down.
        </p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" style={inputStyle} />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What's going on, and where? e.g. 'Montvale Ave has been dug up for weeks — what is it?'"
          rows={3}
          style={{ ...inputStyle, resize: "vertical" }}
        />
        <button
          onClick={() => {
            if (message.trim().length < 5) return;
            onFeedback();
            setName("");
            setMessage("");
          }}
          style={{
            ...condensed,
            width: "100%",
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            padding: "10px 0",
            background: "#17191C",
            border: "none",
            borderRadius: 5,
            color: "#F2B705",
            cursor: "pointer",
          }}
        >
          Send it in
        </button>
      </div>
    </div>
  );
}
