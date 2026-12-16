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

const OUT = new URL("../src/data/park-outlines.json", import.meta.url);
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
// A shape whose nearest edge is farther than this from the park's pin is
// probably the wrong OSM id.
const WARN_METERS = 300;

const r5 = (n) => Math.round(n * 1e5) / 1e5;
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The public servers are often busy: try each, then back off and go round again.
async function overpass() {
  let lastErr;
  for (const wait of [0, 10, 30, 60]) {
    if (wait) {
      console.warn(`  all servers busy, retrying in ${wait}s…`);
      await sleep(wait * 1000);
    }
    for (const url of ENDPOINTS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "woburnworks.com park outlines" },
          body: "data=" + encodeURIComponent(QUERY),
        });
        if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
        const text = await res.text();
        if (!text.trimStart().startsWith("{")) throw new Error(`${url} → not JSON (server error page)`);
        return JSON.parse(text);
      } catch (e) {
        lastErr = e;
        console.warn(`  ${e.message}`);
      }
    }
  }
  throw lastErr;
}

const pt = (g) => [r5(g.lon), r5(g.lat)];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// Join a relation's member ways end to end into closed rings. Pieces that
// don't close (a broken relation in OSM) are reported and left out.
function stitch(lines, onOpen) {
  const rings = [];
  const pool = lines.map((l) => [...l]);
  while (pool.length) {
    let ring = pool.shift();
    let grew = true;
    while (!same(ring[0], ring[ring.length - 1]) && grew) {
      grew = false;
      for (let i = 0; i < pool.length; i++) {
        const l = pool[i];
        const end = ring[ring.length - 1];
        if (same(end, l[0])) ring = ring.concat(l.slice(1));
        else if (same(end, l[l.length - 1])) ring = ring.concat([...l].reverse().slice(1));
        else continue;
        pool.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (same(ring[0], ring[ring.length - 1]) && ring.length >= 4) rings.push(ring);
    else onOpen();
  }
  return rings;
}

function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// OSM element → GeoJSON MultiPolygon coordinates ([[outer, ...holes], ...]).
function polygons(el, warn) {
  if (el.type === "way") {
    const ring = el.geometry.map(pt);
    if (!same(ring[0], ring[ring.length - 1])) ring.push(ring[0]);
    return [[ring]];
  }
  const lines = (role) => el.members.filter((m) => m.type === "way" && m.role === role && m.geometry).map((m) => m.geometry.map(pt));
  const open = () => warn(`${el.type}/${el.id} has a piece that doesn't close; part of the shape is missing`);
  const outers = stitch(lines("outer"), open).map((r) => [r]);
  for (const hole of stitch(lines("inner"), open)) {
    const owner = outers.find(([outer]) => inside(hole[0], outer));
    if (owner) owner.push(hole);
  }
  return outers;
}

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
const { elements } = await overpass();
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
