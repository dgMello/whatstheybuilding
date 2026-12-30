import { SITE_HOST, condensed } from "./shared.jsx";
import { UpdatesFeed } from "./panels.jsx";
import SIDEWALK_TOTALS from "../data/sidewalk-totals.json";
import { BASINS, fmtShare } from "../data/watershed.js";
import { CITY, GOV_SHORT, joinList } from "../city.config.js";

// The landing page: one card per section, then the newest project updates.
// During a storm the Snow card moves first and turns bright.

function SectionCard({ accent, bright, title, big, detail, about, cta, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        textAlign: "left",
        background: bright ? "#F2B705" : "#FFFFFF",
        border: bright ? "2px solid #17191C" : "1px solid #E4E4DF",
        borderTop: `5px solid ${bright ? "#17191C" : accent}`,
        borderRadius: 10,
        padding: "14px 16px 12px",
        fontFamily: "inherit",
        color: "#17191C",
        cursor: "pointer",
      }}
    >
      <span style={{ ...condensed, fontSize: 14, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: bright ? "#17191C" : accent }}>
        {title}
      </span>
      <span style={{ ...condensed, fontSize: 30, fontWeight: 800, lineHeight: 1.05, marginTop: 4 }}>{big}</span>
      {detail && <span style={{ fontSize: 13, fontWeight: 600, color: bright ? "#17191C" : "#4A4E54", marginTop: 2 }}>{detail}</span>}
      <span style={{ fontSize: 13.5, lineHeight: 1.5, color: bright ? "#17191C" : "#4A4E54", margin: "8px 0 12px", flex: 1 }}>{about}</span>
      <span style={{ ...condensed, fontSize: 15, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: bright ? "#17191C" : "#2B5D8C" }}>
        {cta} →
      </span>
    </button>
  );
}

export default function HomeTab({ stats, storm, features, onGo, onJump }) {
  const open = !!storm?.active;
  const snow = (
    <SectionCard
      key="snow"
      accent="#2B5D8C"
      bright={open}
      title="❄ Snow plowing"
      big={open ? "Reporting is open" : "Opens during storms"}
      detail={open ? storm.event : null}
      about={
        open
          ? "Is your street plowed? See what neighbors are reporting, block by block, and add yours in one tap."
          : `During winter storms, neighbors report which streets are plowed, block by block. Bookmark ${SITE_HOST}/#snow for the next storm.`
      }
      cta={open ? "Check or report your street" : "See how it works"}
      onClick={() => onGo("plow")}
    />
  );
  const cards = [
    <SectionCard
      key="projects"
      accent="#E8630A"
      title="Public projects"
      big={`${stats.projects} projects`}
      detail={`${stats.underConstruction} under construction · ${stats.complete} completed`}
      about="Roads, water and sewer, parks and climate work, in plain English, with status, a map and links to the sources."
      cta="See the projects"
      onClick={() => onGo("projects")}
    />,
    features.parks && <SectionCard
      key="parks"
      accent="#2F8F4E"
      title="Parks"
      big={`${stats.parks} parks & open spaces`}
      detail={`${stats.playgrounds} playgrounds · ${stats.splashPads} splash pads · ${stats.trails} with trails`}
      about="Every park, playground, field and conservation area on one map, with what's there and what's changing."
      cta="Find a park"
      onClick={() => onGo("parks")}
    />,
    features.sidewalks && <SectionCard
      key="sidewalks"
      accent="#C0392B"
      title="Sidewalks"
      big={`${SIDEWALK_TOTALS.none} miles with none`}
      detail={`${SIDEWALK_TOTALS.both} mi both sides · ${SIDEWALK_TOTALS.one} mi one side`}
      about="Which streets have a sidewalk on both sides, one side, or none, from state records. Check a walk to any school or address."
      cta="See the sidewalk map"
      onClick={() => onGo("sidewalks")}
    />,
    features.watershed && <SectionCard
      key="watershed"
      accent="#2B7A9B"
      title="Watershed"
      big={`${fmtShare(BASINS[0].percent)} drains to the ${BASINS[0].name}`}
      about="Type your address to see which river the rain on your street ends up in, and follow the brooks and ponds on the way."
      cta="See where your street drains"
      onClick={() => onGo("watershed")}
    />,
    features.snow && snow,
  ].filter(Boolean);
  if (open && features.snow) cards.unshift(cards.pop());

  return (
    <div>
      <h2 style={{ ...condensed, fontSize: 26, fontWeight: 800, textTransform: "uppercase", margin: "4px 0 4px", color: "#17191C" }}>
        What's happening around {CITY.name}
      </h2>
      <p style={{ fontSize: 14.5, color: "#4A4E54", lineHeight: 1.55, margin: "0 0 14px", maxWidth: 680 }}>
        {joinList(
          [
            `What the ${GOV_SHORT} is building`,
            features.parks && "where the parks are",
            features.sidewalks && "which streets have sidewalks",
            features.snow && "during storms, which are plowed",
          ].filter(Boolean),
          true
        )}
        . All in one place, in plain language.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12, marginBottom: 22 }}>
        {cards}
      </div>
      <div style={{ maxWidth: 720 }}>
        <UpdatesFeed onJump={onJump} limit={4} label="Latest project updates" />
        <button
          onClick={() => onGo("projects", "updates")}
          style={{
            ...condensed,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            padding: "6px 0",
            border: "none",
            background: "none",
            color: "#2B5D8C",
            cursor: "pointer",
          }}
        >
          All updates →
        </button>
      </div>
    </div>
  );
}
