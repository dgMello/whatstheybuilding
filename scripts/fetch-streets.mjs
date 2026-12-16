// Builds src/data/woburn-streets.json — every named public street in Woburn,
// MA with its geometry — from OpenStreetMap (via the Overpass API). The snow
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

const OUT = new URL("../src/data/woburn-streets.json", import.meta.url);

// Woburn's city boundary (admin_level 8), searched inside Massachusetts so
// Woburn, England can't match. Interstates are left out: MassDOT plows those,
// not the City. Private ways and parking aisles are left out too.
// `out body geom` returns node ids alongside coordinates, to find intersections.
const QUERY = `
[out:json][timeout:90];
area["name"="Massachusetts"]["admin_level"="4"]->.ma;
rel["boundary"="administrative"]["admin_level"="8"]["name"="Woburn"](area.ma);
map_to_area->.woburn;
way(area.woburn)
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
  console.log("Fetching Woburn streets from OpenStreetMap…");
  const data = await overpass(QUERY, "woburnworks.com street list");
  if (raw) await writeFile(raw, JSON.stringify(data));
  return data;
}

const { elements } = await download();
const streets = buildStreets(elements);
if (streets.length < 100) {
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
console.log(`Wrote ${streets.length} streets (${split} split into sections, ${sections} sections in all) to src/data/woburn-streets.json`);
