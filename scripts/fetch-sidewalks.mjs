// Builds src/data/sidewalk-streets.json (and the small sidewalk-totals.json): which side(s) of every street in the town
// have a sidewalk, from MassDOT's Road Inventory (public domain; credited as
// "Source: MassDOT" in the Sidewalks tab).
//
//   npm run sidewalks
//
// MassDOT records a left and right sidewalk width (feet) per road segment.
// Width > 0 on a side = sidewalk; 0 = none; blank = not recorded. MassDOT
// notes its data isn't always accurate, so spot-check before trusting a street.
//
// Segments with the same street and the same sidewalk values are merged into
// one feature, so a tap on the map highlights every stretch alike.

import { readFile, writeFile } from "node:fs/promises";
import { CITY, userAgent } from "./city.mjs";

const OUT = new URL("../src/data/sidewalk-streets.json", import.meta.url);
const TOTALS = new URL("../src/data/sidewalk-totals.json", import.meta.url);
// Local corrections: streets that are really walking trails (shown as such,
// not as missing sidewalks). Keyed by the street name as shown on the map.
const OVERRIDES = new URL("../src/data/sidewalk-overrides.json", import.meta.url);
const TRAILS = JSON.parse(await readFile(OVERRIDES, "utf8").catch(() => "{}")).trails || {};
const LAYER = "https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/RoadInventory/MapServer/0/query";
const TOWN = CITY.massdotTownId; // MassDOT town id (the layer's City field)
if (!TOWN) {
  console.error("massdotTownId isn't set in src/city.config.js. MassDOT sidewalk data covers Massachusetts towns only.");
  process.exit(1);
}
const PAGE = 2000; // the layer's maxRecordCount
const FIELDS = ["St_Name", "Lt_Sidewlk", "Rt_Sidewlk", "F_F_Class", "Jurisdictn", "Facility", "Length"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(offset) {
  const params = new URLSearchParams({
    where: `City=${Number(TOWN)}`,
    outFields: FIELDS.join(","),
    outSR: "4326",
    geometryPrecision: "5",
    maxAllowableOffset: "0.00002", // ~2 m simplification
    orderByFields: "OBJECTID",
    resultOffset: String(offset),
    resultRecordCount: String(PAGE),
    f: "geojson",
  });
  for (const wait of [0, 10, 30]) {
    if (wait) {
      console.log(`  retrying in ${wait}s…`);
      await sleep(wait * 1000);
    }
    try {
      const res = await fetch(LAYER, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": userAgent("sidewalk map") },
        body: params,
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (d.error) throw new Error(d.error.message || JSON.stringify(d.error));
      return d;
    } catch (e) {
      console.log(`  MassDOT: ${e.message}`);
    }
  }
  throw new Error("MassDOT's server didn't answer. Try again later.");
}

// "MAIN STREET REAR" → "Main Street Rear"; keeps route numbers as-is.
const title = (s) =>
  s
    .toLowerCase()
    .replace(/\b([a-z])([a-z']*)/g, (_, a, b) => a.toUpperCase() + b)
    .replace(/\bMc([a-z])/g, (_, c) => "Mc" + c.toUpperCase());

const side = (w) => (w == null ? null : Number(w));

function classify(a) {
  const name = a.St_Name || "";
  if (/^RAMP/i.test(name) || a.F_F_Class === 1 || a.F_F_Class === 2 || a.Facility === 15 || a.Facility === 16) return "highway";
  const l = side(a.Lt_Sidewlk), r = side(a.Rt_Sidewlk);
  if (l == null && r == null) return "nodata";
  if (l > 0 && r > 0) return "both";
  if (l > 0 || r > 0) return "one";
  return "none";
}

const features = [];
for (let offset = 0; ; offset += PAGE) {
  console.log(`Fetching ${CITY.name} road segments ${offset + 1}–${offset + PAGE} from MassDOT…`);
  const d = await page(offset);
  features.push(...d.features);
  if (d.features.length < PAGE && !d.exceededTransferLimit) break;
}
console.log(`${features.length} segments`);
if (features.length < 50) throw new Error(`Only ${features.length} segments came back; not overwriting.`);

const groups = new Map();
let skipped = 0;
for (const f of features) {
  const a = f.properties;
  if (!a.St_Name || !f.geometry) {
    skipped++; // unnamed connectors, mostly highway pieces
    continue;
  }
  const trail = TRAILS[title(a.St_Name)];
  const cov = trail ? "trail" : classify(a);
  const l = side(a.Lt_Sidewlk), r = side(a.Rt_Sidewlk);
  const priv = a.Jurisdictn === "0";
  // Sidewalk on one side, other side not recorded.
  const unknownSide = cov === "one" && (l == null || r == null);
  const arterial = a.F_F_Class === 3 || a.F_F_Class === 4;
  const key = [a.St_Name, cov, l, r, priv, unknownSide].join("|");
  let g = groups.get(key);
  if (!g) {
    g = { street: title(a.St_Name), cov, note: trail, widths: [l, r], priv, unknownSide, arterial, miles: 0, lines: [] };
    groups.set(key, g);
  }
  g.arterial ||= arterial;
  g.miles += a.Length || 0;
  const geom = f.geometry;
  const parts = geom.type === "LineString" ? [geom.coordinates] : geom.coordinates;
  for (const p of parts) if (p.length > 1) g.lines.push(p);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const used = new Map();
const segments = [...groups.values()]
  .filter((g) => g.lines.length)
  .sort((a, b) => a.street.localeCompare(b.street) || b.miles - a.miles)
  .map((g) => {
    const base = slug(g.street);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    const out = { id: n === 1 ? base : `${base}--${n}`, street: g.street, cov: g.cov, miles: Math.round(g.miles * 1000) / 1000 };
    // Widths in feet, [left, right]; null = not recorded. Only when meaningful.
    if (g.cov === "both" || g.cov === "one") out.ft = g.widths;
    if (g.priv) out.priv = 1;
    if (g.unknownSide) out.unk = 1;
    if (g.arterial) out.art = 1;
    if (g.note) out.note = g.note;
    out.lines = g.lines;
    return out;
  });

const sum = (pred) => Math.round(segments.filter(pred).reduce((t, s) => t + s.miles, 0) * 10) / 10;
// Public streets only (private/unaccepted ways and highways left out). Small,
// so the header and Home page can show it without loading the map data.
const totals = {
  generated: new Date().toISOString().slice(0, 10),
  both: sum((s) => !s.priv && s.cov === "both"),
  one: sum((s) => !s.priv && s.cov === "one"),
  none: sum((s) => !s.priv && s.cov === "none"),
  nodata: sum((s) => !s.priv && s.cov === "nodata"),
  trail: sum((s) => s.cov === "trail"),
  private: sum((s) => s.priv && s.cov !== "highway" && s.cov !== "trail"),
};
await writeFile(TOTALS, JSON.stringify(totals, null, 2) + "\n");
console.log(
  `Public streets: ${sum((s) => !s.priv && s.cov === "both")} mi both sides, ${sum((s) => !s.priv && s.cov === "one")} mi one side, ` +
    `${sum((s) => !s.priv && s.cov === "none")} mi none, ${sum((s) => !s.priv && s.cov === "nodata")} mi no data. ` +
    `Private ways: ${sum((s) => s.priv && s.cov !== "highway")} mi. Skipped ${skipped} unnamed segments.`
);

await writeFile(
  OUT,
  JSON.stringify({
    generated: new Date().toISOString().slice(0, 10),
    source: "MassDOT Road Inventory (public domain)",
    segments,
  })
);
console.log(`Wrote ${segments.length} features to src/data/sidewalk-streets.json`);
