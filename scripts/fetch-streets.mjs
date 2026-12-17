// Builds src/data/streets.json — every named public street in the town (from
// src/city.config.js) with its geometry — from OpenStreetMap (via the Overpass API). The snow
// plow tracker uses it for the street map and the street search.
//
//   npm run streets
//
// Long streets are cut into sections at cross streets (see street-sections.mjs),
// because one person can only see part of a 2 km street. Reports are stored
// per section id: the street's slug for a short street ("main-street"), or
// slug--N for a section of a long one ("russell-street--2"). Re-running can
// move section boundaries, so only re-run when streets change (new
// subdivisions etc.): open reports would land on the wrong stretch for a day.
//
// Data © OpenStreetMap contributors, ODbL (credited in the Snow tab).

import { readFile, writeFile } from "node:fs/promises";
import { overpass } from "./overpass.mjs";
import { buildStreets } from "./street-sections.mjs";
import { CITY, cityArea, userAgent } from "./city.mjs";

const OUT = new URL("../src/data/streets.json", import.meta.url);

// The town boundary (see cityArea in city.mjs: by relation id, or by name
// inside the state so a same-named town elsewhere can't match). Interstates are
// left out: the state plows those, not the town. Private ways and parking
// aisles are left out too.
// `out body geom` returns node ids alongside coordinates, to find intersections.
const QUERY = `
[out:json][timeout:90];
${cityArea()}
way(area.city)
  ["highway"~"^(trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street)$"]
  ["name"]
  ["access"!~"^(private|no)$"];
out body geom;
`;

// Optional: OSM_RAW=path saves the raw download there, or reuses it if it
// exists, so section rules can be tuned without hitting Overpass again.
async function download() {
  const raw = process.env.OSM_RAW;
  if (raw) {
    try {
      const cached = JSON.parse(await readFile(raw, "utf8"));
      console.log(`Using cached OpenStreetMap data from ${raw}`);
      return cached;
    } catch {
      // Not cached yet: download and save below.
    }
  }
  console.log(`Fetching ${CITY.name} streets from OpenStreetMap…`);
  const data = await overpass(QUERY, userAgent("street list"));
  if (raw) await writeFile(raw, JSON.stringify(data));
  return data;
}

const { elements } = await download();
const streets = buildStreets(elements);
if (streets.length < 15) {
  throw new Error(`Only ${streets.length} streets found — the boundary query probably failed. Not overwriting.`);
}

await writeFile(
  OUT,
  JSON.stringify({
    generated: new Date().toISOString().slice(0, 10),
    source: "© OpenStreetMap contributors (ODbL)",
    streets,
  })
);
const sections = streets.reduce((n, s) => n + s.sections.length, 0);
const split = streets.filter((s) => s.sections.length > 1).length;
console.log(`Wrote ${streets.length} streets (${split} split into sections, ${sections} sections in all) to src/data/streets.json`);
