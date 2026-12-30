// Builds src/data/watershed.json: which watershed each part of town drains to,
// plus the rivers, brooks and ponds the water runs through.
//
//   npm run watershed
//
// Drainage areas: USGS Watershed Boundary Dataset (public domain, whole US).
// It nests by code: a 12-digit "subwatershed" (Aberjona River, 010900010501)
// belongs to the 10-digit watershed its code starts with (Mystic River,
// 0109000105). The map colors by the 10-digit one.
// Town line, streams and ponds: © OpenStreetMap contributors (ODbL).
//
// watershed-totals.json holds each watershed's share of town, small enough for
// Home and the header. Until this script has run its `basins` is empty and the
// Watershed tab stays hidden.

import { writeFile } from "node:fs/promises";
import { overpass } from "./overpass.mjs";
import { CITY, cityArea, userAgent } from "./city.mjs";
import { inside, polygons, pt } from "./osm-shapes.mjs";

const OUT = new URL("../src/data/watershed.json", import.meta.url);
const TOTALS = new URL("../src/data/watershed-totals.json", import.meta.url);
const WBD = "https://hydro.nationalmap.gov/arcgis/rest/services/wbd/MapServer";
const MIN_POND_ACRES = 0.75; // unnamed ponds smaller than this are left out
const GRID_METERS = 40; // sample spacing when measuring shares of town

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wbd(layer, params) {
  let last;
  for (const wait of [0, 10, 30]) {
    if (wait) {
      console.log(`  retrying in ${wait}s…`);
      await sleep(wait * 1000);
    }
    try {
      const res = await fetch(`${WBD}/${layer}/query`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": userAgent("watershed map") },
        body: new URLSearchParams(params),
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (d.error) throw new Error(d.error.message || JSON.stringify(d.error));
      return d.features;
    } catch (e) {
      last = e;
      console.log(`  USGS: ${e.message}`);
    }
  }
  throw new Error(`USGS's server didn't answer (${last.message}). Try again later.`);
}

// ---------------------------------------------------------------- geometry
const multiOf = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const inMulti = (p, multi) => multi.some(([outer, ...holes]) => inside(p, outer) && !holes.some((h) => inside(p, h)));

function boundsOf(multi) {
  const xs = multi.flatMap(([outer]) => outer.map((p) => p[0]));
  const ys = multi.flatMap(([outer]) => outer.map((p) => p[1]));
  const min = (a) => a.reduce((m, v) => Math.min(m, v), Infinity);
  const max = (a) => a.reduce((m, v) => Math.max(m, v), -Infinity);
  return [min(xs), min(ys), max(xs), max(ys)];
}

const M = 111320; // meters per degree of latitude
const squish = Math.cos((CITY.center[0] * Math.PI) / 180);

function acres(multi) {
  const ring = (r) => Math.abs(r.reduce((t, [x, y], i) => t + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2);
  return (multi.reduce((t, [outer, ...holes]) => t + ring(outer) - holes.reduce((h, r) => h + ring(r), 0), 0) * M * M * squish) / 4046.86;
}

// ------------------------------------------------------------ 1. town line
console.log(`Fetching the ${CITY.name} line from OpenStreetMap…`);
const [town] = (await overpass(`[out:json][timeout:60];\n${cityArea()}\nrel(pivot.city);\nout geom;`, userAgent("watershed map"))).elements;
if (!town) throw new Error(`No boundary for ${CITY.name} in OpenStreetMap; check osmBoundary in src/city.config.js.`);
const townShape = polygons(town, (m) => console.warn(`  ⚠ ${m}`));
if (!townShape.length) throw new Error("The town boundary didn't form a closed shape.");
const tb = boundsOf(townShape);

// ------------------------------------------------------- 2. drainage areas
console.log("Fetching drainage areas from USGS…");
const found = await wbd(6, {
  where: "1=1",
  geometry: tb.join(","),
  geometryType: "esriGeometryEnvelope",
  inSR: "4326",
  spatialRel: "esriSpatialRelIntersects",
  outFields: "huc12,name",
  outSR: "4326",
  geometryPrecision: "5",
  maxAllowableOffset: "0.00005", // ~5 m simplification
  f: "geojson",
});
const areas = found.map((f) => ({ huc12: f.properties.huc12, huc10: f.properties.huc12.slice(0, 10), name: f.properties.name, shape: multiOf(f.geometry), n: 0 }));

// Share of town in each: count points on a grid.
let points = 0;
let missed = 0;
const dy = GRID_METERS / M;
const dx = dy / squish;
for (let y = tb[1] + dy / 2; y < tb[3]; y += dy) {
  for (let x = tb[0] + dx / 2; x < tb[2]; x += dx) {
    if (!inMulti([x, y], townShape)) continue;
    points++;
    const a = areas.find((s) => inMulti([x, y], s.shape));
    if (a) a.n++;
    else missed++;
  }
}
if (!points || missed / points > 0.02) {
  throw new Error(`${missed} of ${points} sample points in town fall in no drainage area; something is wrong with the download. Not overwriting.`);
}
// The search box is bigger than the town: keep only what town land drains to.
const kept = areas.filter((a) => a.n > 0);

const codes = [...new Set(kept.map((a) => a.huc10))];
const names = await wbd(5, { where: `huc10 IN (${codes.map((c) => `'${c}'`).join(",")})`, outFields: "huc10,name", returnGeometry: "false", f: "json" });
const nameOf = new Map(names.map((f) => [f.attributes.huc10, f.attributes.name]));
const basins = codes
  .map((huc10) => {
    const n = kept.filter((a) => a.huc10 === huc10).reduce((t, a) => t + a.n, 0);
    return { huc10, name: nameOf.get(huc10) || huc10, percent: Math.round((n / points) * 1000) / 10 };
  })
  .sort((a, b) => b.percent - a.percent);

// ------------------------------------------------------ 3. streams & ponds
// Over the whole of the main watershed's local drainage area, so you can follow
// the water downstream past the town line.
const all = [tb, ...kept.filter((a) => a.huc10 === basins[0].huc10 && a.n / points > 0.05).map((a) => boundsOf(a.shape))];
const box = [0, 1].map((i) => Math.min(...all.map((b) => b[i]))).concat([2, 3].map((i) => Math.max(...all.map((b) => b[i]))));
const bbox = [box[1], box[0], box[3], box[2]].map((n) => n.toFixed(5)).join(",");
console.log("Fetching streams and ponds from OpenStreetMap…");
const { elements } = await overpass(
  `[out:json][timeout:120];
(
  way["waterway"~"^(river|stream|canal)$"](${bbox});
  way["natural"="water"](${bbox});
  relation["natural"="water"]["type"="multipolygon"](${bbox});
);
out geom;`,
  userAgent("watershed map")
);

const inTown = (line) => line.some((p) => inMulti(p, townShape));
const streams = new Map();
const ponds = [];
for (const el of elements) {
  const t = el.tags || {};
  if (t.waterway && el.type === "way") {
    const line = el.geometry.map(pt);
    const under = !!t.tunnel && t.tunnel !== "no"; // culverts and pipes
    const key = `${t.name || ""}|${under}`;
    if (!streams.has(key)) streams.set(key, { ...(t.name && { name: t.name }), ...(under && { under }), town: false, lines: [] });
    const s = streams.get(key);
    s.lines.push(line);
    s.town ||= inTown(line);
  } else if (t.natural === "water") {
    // River and canal areas: the line layer already draws them.
    if (/^(river|stream|canal|wastewater|basin)$/.test(t.water || "")) continue;
    const shape = polygons(el, (m) => console.warn(`  ⚠ ${m}`));
    if (!shape.length) continue;
    const size = acres(shape);
    if (!t.name && size < MIN_POND_ACRES) continue;
    ponds.push({ ...(t.name && { name: t.name }), acres: Math.round(size * 10) / 10, town: shape.some(([o]) => inTown(o)), shape });
  }
}
if (!streams.size) throw new Error("No streams came back; the query probably failed. Not overwriting.");

const generated = new Date().toISOString().slice(0, 10);
await writeFile(
  OUT,
  JSON.stringify({
    generated,
    source: "USGS Watershed Boundary Dataset (public domain); © OpenStreetMap contributors (ODbL)",
    town: townShape,
    areas: kept.map(({ n, ...a }) => ({ ...a, percent: Math.round((n / points) * 1000) / 10 })),
    streams: [...streams.values()],
    ponds: ponds.sort((a, b) => b.acres - a.acres),
  })
);
await writeFile(TOTALS, JSON.stringify({ generated, basins }, null, 2) + "\n");
console.log(`Wrote ${kept.length} drainage areas, ${streams.size} streams and ${ponds.length} ponds to src/data/watershed.json`);
for (const b of basins) console.log(`  ${b.name}: ${b.percent}% of ${CITY.name}`);
