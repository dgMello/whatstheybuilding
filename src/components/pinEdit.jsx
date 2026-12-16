import { useRef, useState } from "react";

// Pin edit mode, shared by the Projects map and the Parks map: on in
// `npm run dev`, or on any deploy by adding ?edit to the URL. Pins become
// draggable and a panel shows the new coords to paste into the data file.
// Moves are kept in this browser's localStorage only; nothing is saved to the site.
export const EDIT_MODE = import.meta.env.DEV || new URLSearchParams(window.location.search).has("edit");

export const round5 = (n) => Math.round(n * 1e5) / 1e5;

function loadEdits(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function saveEdits(key, edits) {
  try {
    localStorage.setItem(key, JSON.stringify(edits));
  } catch {
    // Private mode / blocked storage: edits just won't survive a reload.
  }
}

// Moved pins as { [id]: [lat, lng] }. editsRef is for map event handlers,
// which are bound once and would otherwise see stale state.
export function usePinEdits(storageKey) {
  const [edits, setEdits] = useState(() => (EDIT_MODE ? loadEdits(storageKey) : {}));
  const editsRef = useRef(edits);
  editsRef.current = edits;
  const update = (next) => {
    setEdits(next);
    saveEdits(storageKey, next);
  };
  return [edits, editsRef, update];
}

// `moved` is [{ label, lines }] for every edited item, including filtered-out
// ones; `lines` are the data-file lines to paste (e.g. "coords: [42.1, -71.1],").
export const coordsLine = ([lat, lng]) => `coords: [${lat}, ${lng}],`;

export function EditPanel({ moved, onReset, file, hint, noun = "pin" }) {
  const [copied, setCopied] = useState(false);
  const text = moved.map((m) => [`// ${m.label}`, ...m.lines].join("\n")).join("\n");
  const rows = moved.reduce((n, m) => n + 1 + m.lines.length, 0);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the text is selectable in the box below.
    }
  };

  const btn = {
    flex: 1,
    padding: "6px 0",
    fontFamily: "inherit",
    fontSize: 12.5,
    fontWeight: 700,
    border: "1px solid #D8D8D2",
    borderRadius: 5,
    cursor: "pointer",
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 38,
        right: 10,
        width: "calc(100% - 20px)",
        maxWidth: 340,
        zIndex: 3,
        background: "#FFFFFF",
        borderTop: "4px solid #E8630A",
        borderRadius: 8,
        boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
        padding: "10px 12px",
        fontSize: 12.5,
        color: "#33363B",
      }}
    >
      <div style={{ fontWeight: 700, color: "#17191C", marginBottom: 4 }}>✥ Pin edit mode</div>
      {moved.length === 0 ? (
        <div style={{ lineHeight: 1.45 }}>
          Drag any pin to its correct spot (zoom in first for accuracy). New coordinates will show up here to copy
          into <code>{file}</code>.{hint && ` ${hint}`}
        </div>
      ) : (
        <>
          <textarea
            readOnly
            value={text}
            rows={Math.min(rows, 8)}
            onFocus={(e) => e.target.select()}
            style={{
              width: "100%",
              fontFamily: "ui-monospace, Menlo, monospace",
              fontSize: 11.5,
              border: "1px solid #E4E4DF",
              borderRadius: 4,
              padding: 6,
              resize: "none",
              marginBottom: 6,
            }}
          />
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={copy} style={{ ...btn, background: "#17191C", color: "#F2B705", border: "none" }}>
              {copied ? "Copied!" : `Copy ${moved.length} ${noun}${moved.length === 1 ? "" : "s"}`}
            </button>
            <button onClick={onReset} style={{ ...btn, background: "#FAFAF8", color: "#33363B" }}>
              Reset
            </button>
          </div>
        </>
      )}
    </div>
  );
}
