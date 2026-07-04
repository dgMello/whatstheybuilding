import { PHASES, PHASE_COLORS, COORDS } from "../data/projects.js";

export default function MapView({ projects, selected, onSelect }) {
  return (
    <div
      style={{
        background: "#E9EBE4",
        border: "1px solid #D8D8D2",
        borderRadius: 10,
        overflow: "hidden",
        marginBottom: 12,
      }}
    >
      <svg viewBox="0 0 360 420" style={{ width: "100%", display: "block" }} role="img" aria-label="Map of Woburn projects">
        <rect x="0" y="0" width="360" height="420" fill="#E9EBE4" />
        <ellipse cx="140" cy="316" rx="46" ry="30" fill="#CDE0CB" />
        <ellipse cx="70" cy="330" rx="34" ry="24" fill="#CDE0CB" />
        <ellipse cx="142" cy="312" rx="26" ry="17" fill="#AECBDE" />
        <text x="142" y="345" textAnchor="middle" fontSize="9.5" fill="#6B6F76" fontFamily="'Public Sans', sans-serif">
          Horn Pond
        </text>
        <path d="M 296 420 L 308 0" stroke="#C9CBC4" strokeWidth="9" fill="none" />
        <path d="M 296 420 L 308 0" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 7" fill="none" />
        <g transform="translate(288, 190)">
          <rect x="-13" y="-9" width="26" height="18" rx="3" fill="#2B5D8C" />
          <text x="0" y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF" fontFamily="'Barlow Condensed', sans-serif">
            93
          </text>
        </g>
        <path d="M 360 208 L 236 0" stroke="#C9CBC4" strokeWidth="9" fill="none" />
        <path d="M 360 208 L 236 0" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 7" fill="none" />
        <g transform="translate(330, 140)">
          <rect x="-13" y="-9" width="26" height="18" rx="3" fill="#2B5D8C" />
          <text x="0" y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF" fontFamily="'Barlow Condensed', sans-serif">
            95
          </text>
        </g>
        <path d="M 186 420 C 196 300 200 140 208 0" stroke="#D5D7D0" strokeWidth="6" fill="none" />
        <text x="176" y="180" fontSize="9.5" fill="#8A8F98" fontFamily="'Public Sans', sans-serif" transform="rotate(-84 176 180)">
          Main St (Rte 38)
        </text>
        <circle cx="196" cy="238" r="4" fill="#8A8F98" />
        <text x="206" y="242" fontSize="9.5" fill="#6B6F76" fontFamily="'Public Sans', sans-serif">
          Woburn Center
        </text>
        {projects.map((p) => {
          const c = COORDS[p.id];
          if (!c) return null;
          const sel = selected === p.id;
          return (
            <g
              key={p.id}
              transform={`translate(${c.x}, ${c.y})`}
              onClick={() => onSelect(sel ? null : p.id)}
              style={{ cursor: "pointer" }}
            >
              {sel && <circle r="16" fill={PHASE_COLORS[p.phase]} opacity="0.22" />}
              <rect
                x={sel ? -9 : -7}
                y={sel ? -9 : -7}
                width={sel ? 18 : 14}
                height={sel ? 18 : 14}
                rx="2.5"
                transform="rotate(45)"
                fill={PHASE_COLORS[p.phase]}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {sel && (
                <text y="-16" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#17191C" fontFamily="'Public Sans', sans-serif">
                  {p.name.length > 30 ? p.name.slice(0, 28) + "…" : p.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", padding: "10px 14px", background: "#FFFFFF", borderTop: "1px solid #E4E4DF" }}>
        {PHASES.map((ph, i) => (
          <span key={ph} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#4A4E54" }}>
            <span style={{ width: 10, height: 10, background: PHASE_COLORS[i], transform: "rotate(45deg)", borderRadius: 2, display: "inline-block" }} />
            {ph}
          </span>
        ))}
      </div>
    </div>
  );
}
