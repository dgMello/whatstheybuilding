// Builds src/data/park-outlines.json: the real shape of each park, from
// OpenStreetMap (via the Overpass API). Each park in src/data/parks.js names
// its shape with `osm: "way/123"` / `"relation/456"` (or an array of them).
//
//   npm run parks
//
// Re-run after adding a park or an `osm` id, or when someone improves a shape
// on openstreetmap.org. Parks without an `osm` id (or whose shape can't be
// fetched) keep their hand-drawn bbox on the map.
//
// Data © OpenStreetMap contributors, ODbL (credited in the Parks tab).

import { writeFile } from "node:fs/promises";
import { PARKS } from "../src/data/parks.js";
import { overpass } from "./overpass.mjs";
import { userAgent } from "./city.mjs";
import { inside, polygons } from "./osm-shapes.mjs";

const OUT = new URL("../src/data/park-outlines.json", import.meta.url);
// A shape whose nearest edge is farther than this from the park's pin is
// probably the wrong OSM id.
const WARN_METERS = 300;

const refsOf = (p) => (p.osm ? [].concat(p.osm) : []);

const wanted = PARKS.flatMap(refsOf);
const ids = (type) => wanted.filter((r) => r.startsWith(type + "/")).map((r) => r.split("/")[1]);
const QUERY = `
[out:json][timeout:90];
(
  way(id:${ids("way").join(",") || 0});
  relation(id:${ids("relation").join(",") || 0});
);
out geom;
`;

// Distance in meters from a [lat, lng] pin to a shape (0 if inside it).
function distanceTo([lat, lng], multi) {
  const k = Math.cos((lat * Math.PI) / 180);
  if (multi.some(([outer]) => inside([lng, lat], outer))) return 0;
  let best = Infinity;
  for (const [outer] of multi) {
    for (const [x, y] of outer) best = Math.min(best, Math.hypot((x - lng) * k, y - lat) * 111320);
  }
  return best;
}

console.log(`Fetching ${wanted.length} park shapes from OpenStreetMap…`);
const { elements } = await overpass(QUERY, userAgent("park outlines"));
const byRef = new Map(elements.map((e) => [`${e.type}/${e.id}`, e]));

const outlines = {};
const problems = [];
for (const p of PARKS) {
  const refs = refsOf(p);
  if (!refs.length) continue;
  const multi = [];
  for (const ref of refs) {
    const el = byRef.get(ref);
    if (!el) problems.push(`${p.id}: ${ref} not found in OpenStreetMap`);
    else multi.push(...polygons(el, (m) => problems.push(`${p.id}: ${m}`)));
  }
  if (!multi.length) continue;
  const off = distanceTo(p.coords, multi);
  if (off > WARN_METERS) problems.push(`${p.id}: shape is ${Math.round(off)} m from the park's pin; check its osm id`);
  outlines[p.id] = multi;
}

const found = Object.keys(outlines).length;
const expected = PARKS.filter((p) => p.osm).length;
problems.forEach((m) => console.warn(`  ⚠ ${m}`));
if (found < expected / 2) {
  throw new Error(`Only ${found} of ${expected} shapes came back; the query probably failed. Not overwriting.`);
}

await writeFile(
  OUT,
  JSON.stringify({
    generated: new Date().toISOString().slice(0, 10),
    source: "© OpenStreetMap contributors (ODbL)",
    outlines,
  })
);
console.log(`Wrote ${found} of ${expected} park outlines to src/data/park-outlines.json`);
