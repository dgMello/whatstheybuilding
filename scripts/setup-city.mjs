// Sets this repo up for another town: rewrites src/city.config.js and the
// starter data files, then downloads the town's streets, park outlines and
// (in Massachusetts) sidewalks.
//
//   npm run setup -- "Burlington, MA"
//   npm run setup -- "Burlington, MA" --yes        # accept every default
//   npm run setup -- "Burlington, MA" --domain burlingtonworks.org --email hi@burlingtonworks.org
//
// Other flags: --site-name "Burlington Works", --government "Town of Burlington",
// --mapbox pk.…, --goatcounter code, --projects-url https://…, --no-snow.
//
// It replaces the projects, parks and schools lists with ones for the new town
// (projects start empty; parks and schools come from OpenStreetMap and need a
// person to check them). Run it on a fresh fork, not on a site whose data you
// want to keep. Needs internet: Nominatim, Overpass and (MA) MassDOT.

import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { overpass } from "./overpass.mjs";
import { stateName } from "./city.mjs";

const src = (p) => new URL(`../src/${p}`, import.meta.url);
const today = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : undefined;
};
const yes = args.includes("--yes");
const SWITCHES = ["--yes", "--no-snow"];
// The town is the one argument that isn't a flag or a flag's value.
const place = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--") && !SWITCHES.includes(args[i - 1])));
const m = place?.match(/^\s*(.+?)\s*,\s*([A-Za-z]{2})\s*$/);
if (!m || !stateName(m[2])) {
  console.error('Usage: npm run setup -- "Town, ST"   (a US town and its two-letter state code)');
  process.exit(1);
}
const [, townArg, st] = m;
const state = st.toUpperCase();

const rl = yes ? null : createInterface({ input: process.stdin, output: process.stdout });
async function ask(question, def, flagValue) {
  if (flagValue !== undefined) return flagValue;
  if (yes) return def;
  const a = (await rl.question(`${question}${def ? ` [${def}]` : ""}: `)).trim();
  return a || def;
}

const UA = { "user-agent": "whatstheybuilding setup (https://github.com/dgMello/whatstheybuilding)" };
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
const r5 = (n) => Math.round(n * 1e5) / 1e5;
const r4 = (n) => Math.round(n * 1e4) / 1e4;

// ------------------------------------------------------- 1. find the town
console.log(`\nLooking up ${townArg}, ${state} in OpenStreetMap (Nominatim)…`);
const nq = new URLSearchParams({ city: townArg, state: stateName(state), country: "us", format: "jsonv2", addressdetails: "0", limit: "10" });
const nres = await fetch(`https://nominatim.openstreetmap.org/search?${nq}`, { headers: UA });
if (!nres.ok) throw new Error(`Nominatim answered HTTP ${nres.status}`);
const hits = (await nres.json()).filter((h) => h.osm_type === "relation" && h.category === "boundary");
if (!hits.length) {
  console.error(`Couldn't find a town boundary for "${townArg}, ${state}". Check the spelling, or set osmBoundary in src/city.config.js by hand.`);
  process.exit(1);
}
const town = hits[0];
const name = town.name || townArg;
const [south, north, west, east] = town.boundingbox.map(Number);
console.log(`  found ${town.display_name} (OSM relation ${town.osm_id})`);

// Boundary tags say whether it's a city or a town, where mapped.
const AREA = `rel(${town.osm_id});\nmap_to_area->.city;`;
const tagData = await overpass(
  `[out:json][timeout:60];
rel(${town.osm_id})->.b;
.b out tags;
.b map_to_area->.city;
nwr(area.city)["amenity"="townhall"];
out center tags;`,
  UA["user-agent"]
);
const boundaryTags = tagData.elements.find((e) => e.type === "relation" && e.id === Number(town.osm_id))?.tags || {};
const kind = /city/i.test(boundaryTags.border_type || boundaryTags["place"] || "") ? "City" : "Town";
const hall = tagData.elements.find((e) => e.tags?.amenity === "townhall" && e.center && /town|city/i.test(e.tags.name || ""));

// --------------------------------------------------------- 2. ask the rest
const government = await ask("Local government name", `${kind} of ${name}`, flag("government"));
const siteName = await ask("Site name", `${name} Works`, flag("site-name"));
const domain = await ask("Domain the site will live at (blank until you have one)", "", flag("domain"));
let contactEmail = await ask("Contact email shown on the site", domain ? `info@${domain}` : "", flag("email"));
while (!contactEmail && !yes) contactEmail = await ask("A contact email is needed for corrections and tips", "");
const mapboxToken = await ask("Mapbox public token, pk.… (free at mapbox.com; maps need it)", "", flag("mapbox"));
const goatcounter = await ask("GoatCounter site code for visit counts (blank for none)", "", flag("goatcounter"));
const projectsPageUrl = await ask(`${government}'s web page listing its projects or capital plan (blank if none)`, "", flag("projects-url"));
rl?.close();

// ----------------------------------------------------- 3. map center & zoom
const center = hall ? [r5(hall.center.lat), r5(hall.center.lon)] : [r5(Number(town.lat)), r5(Number(town.lon))];
const span = Math.max(east - west, (north - south) * 1.35);
const zoom = Math.max(10, Math.min(15, Math.round(Math.log2(492 / span)) + 1));
const padX = (east - west) * 0.08, padY = (north - south) * 0.08;
const bbox = [r4(west - padX), r4(south - padY), r4(east + padX), r4(north + padY)];
console.log(`  center ${hall ? `(${hall.tags.name})` : "(town centroid)"} ${center.join(", ")}, zoom ${zoom}`);

// --------------------------------------------- 4. MassDOT town id (MA only)
let massdotTownId = null;
if (state === "MA") {
  console.log("Finding the MassDOT town id…");
  const q = new URLSearchParams({
    geometry: `${center[1]},${center[0]}`, geometryType: "esriGeometryPoint", inSR: "4326",
    spatialRel: "esriSpatialRelIntersects", distance: "400", units: "esriSRUnit_Meter",
    outFields: "City", returnGeometry: "false", f: "json",
  });
  try {
    const res = await fetch(`https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/RoadInventory/MapServer/0/query?${q}`, { headers: UA, signal: AbortSignal.timeout(60_000) });
    const counts = {};
    for (const f of (await res.json()).features || []) counts[f.attributes.City] = (counts[f.attributes.City] || 0) + 1;
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (best) massdotTownId = Number(best[0]);
    console.log(massdotTownId ? `  MassDOT town id ${massdotTownId}` : "  none found; sidewalks will be off");
  } catch (e) {
    console.warn(`  MassDOT didn't answer (${e.message}); sidewalks will be off. Set massdotTownId by hand and run npm run sidewalks later.`);
  }
}
const features = { parks: true, sidewalks: !!massdotTownId, snow: !args.includes("--no-snow") };

// ------------------------------------------------------- 5. parks & schools
console.log("Fetching parks, playgrounds and schools from OpenStreetMap…");
const osm = await overpass(
  `[out:json][timeout:120];
${AREA}
(
  nwr(area.city)["leisure"~"^(park|nature_reserve|recreation_ground|dog_park)$"]["name"];
  nwr(area.city)["boundary"="protected_area"]["name"]["access"!~"^(private|no)$"];
  nwr(area.city)["leisure"~"^(playground|pitch|swimming_pool|splash_pad|water_park)$"];
  nwr(area.city)["playground"="splash_pad"];
  nwr(area.city)["amenity"="school"]["name"];
);
out center bb tags;`,
  UA["user-agent"]
);
const els = osm.elements.filter((e) => e.tags);
const ctr = (e) => (e.center ? [e.center.lat, e.center.lon] : [e.lat, e.lon]);
const box = (e) => (e.bounds ? [e.bounds.minlat, e.bounds.maxlat, e.bounds.minlon, e.bounds.maxlon] : null);
const inside = (pt, b) => b && pt[0] >= b[0] && pt[0] <= b[1] && pt[1] >= b[2] && pt[1] <= b[3];
const isPark = (t) => ["park", "nature_reserve", "recreation_ground", "dog_park"].includes(t.leisure) || t.boundary === "protected_area";
const unique = (base, used) => { let id = base, n = 2; while (used.has(id)) id = `${base}-${n++}`; used.add(id); return id; };

const parkEls = els.filter((e) => isPark(e.tags) && e.type !== "node" && !/private/i.test(e.tags.access || ""));
// Same-named pieces (one park drawn as several shapes) become one park.
const byName = new Map();
for (const e of parkEls) {
  const k = e.tags.name.toLowerCase();
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(e);
}
const features_ = els.filter((e) => !isPark(e.tags) && e.tags.amenity !== "school");
const usedIds = new Set();
const parks = [...byName.values()]
  .map((group) => {
    const main = group.reduce((a, b) => (area(b) > area(a) ? b : a));
    const t = main.tags;
    const boxes = group.map(box).filter(Boolean);
    const amen = new Set();
    for (const f of features_) {
      if (!boxes.some((b) => inside(ctr(f), b))) continue;
      const ft = f.tags;
      if (ft.leisure === "playground" && ft.playground !== "splash_pad") amen.add("playground");
      if (ft.leisure === "splash_pad" || ft.leisure === "water_park" || ft.playground === "splash_pad") amen.add("splash pad");
      if (ft.leisure === "swimming_pool" && !/private|customers|members/i.test(ft.access || "")) amen.add("pool");
      if (ft.leisure === "pitch") amen.add(/tennis|basketball|pickleball|volleyball/i.test(ft.sport || "") ? "courts" : "fields");
    }
    const type = t.leisure === "nature_reserve" || t.boundary === "protected_area" ? "conservation" : t.leisure === "recreation_ground" && !amen.has("playground") ? "field" : "park";
    return {
      id: unique(slug(t.name), usedIds),
      name: t.name,
      type,
      hood: "",
      coords: ctr(main).map(r5),
      osm: group.length === 1 ? `${main.type}/${main.id}` : group.map((e) => `${e.type}/${e.id}`),
      address: [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "),
      amenities: ["playground", "splash pad", "pool", "trails", "fields", "courts"].filter((a) => amen.has(a)),
      about: "",
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
function area(e) {
  const b = box(e);
  return b ? (b[1] - b[0]) * (b[3] - b[2]) : 0;
}

const schoolIds = new Set();
const schools = els
  .filter((e) => e.tags.amenity === "school" && !/college|university|preschool|nursery|daycare/i.test(e.tags.name))
  .map((e) => {
    const n = e.tags.name;
    const grades = e.tags.grades || (/high/i.test(n) ? "9–12" : /middle|junior/i.test(n) ? "6–8" : /elementary|primary/i.test(n) ? "K–5" : "");
    return { id: unique(slug(n.replace(/\b(school|elementary|middle|high)\b/gi, "").trim() || n), schoolIds), name: n, grades, coords: ctr(e).map(r5), osm: `${e.type}/${e.id}` };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
console.log(`  ${parks.length} parks and open spaces, ${schools.length} schools`);

// -------------------------------------------------------- 6. write config
const js = (v) => JSON.stringify(v);
let cfg = await readFile(src("city.config.js"), "utf8");
const set = (key, value) => {
  const re = new RegExp(`^(  ${key}:)[\\s\\S]*?,$`, "m");
  if (!re.test(cfg)) throw new Error(`city.config.js has no "${key}:" line`);
  cfg = cfg.replace(re, `$1 ${value},`);
};
set("name", js(name));
set("state", js(state));
set("government", js(government));
set("siteName", js(siteName));
set("domain", js(domain));
set("contactEmail", js(contactEmail));
set("center", js(center).replace(/,/g, ", "));
set("zoom", zoom);
set("bbox", js(bbox).replace(/,/g, ", "));
set("osmBoundary", Number(town.osm_id));
set("massdotTownId", js(massdotTownId));
set("features", `{ parks: ${features.parks}, sidewalks: ${features.sidewalks}, watershed: true, snow: ${features.snow} }`);
set("plowApiUrl", '""');
set("mapboxToken", js(mapboxToken));
set("goatcounter", js(goatcounter));
set("projectsPageUrl", js(projectsPageUrl));
set("dataSources", js(`${government} project listings, capital plan and budget · public meeting records · local news`));
set("recreation", `{ name: ${js(`${name} Recreation`)}, phone: "" }`);
await writeFile(src("city.config.js"), cfg);

// ---------------------------------------------------- 7. starter data files
// Keep each file's helpers and comments; replace only its data.
async function replaceArray(file, constName, items, header) {
  let s = await readFile(src(file), "utf8");
  const start = s.indexOf(`export const ${constName} = [`);
  const end = s.indexOf("\n];\n", start);
  if (start < 0 || end < 0) throw new Error(`Couldn't find ${constName} in ${file}`);
  // One `key: value,` per line, arrays on one line, like the hand-written entries.
  const value = (v) => (Array.isArray(v) ? `[${v.map(value).join(", ")}]` : JSON.stringify(v));
  const body = items.map((x) => `  {\n${Object.entries(x).map(([k, v]) => `    ${k}: ${value(v)},`).join("\n")}\n  },`).join("\n");
  s = s.slice(0, start) + `export const ${constName} = [${body ? "\n" + body : ""}` + s.slice(end);
  s = s.replace(header.re, header.to);
  await writeFile(src(file), s);
}
await replaceArray("data/projects.js", "PROJECTS", [], { re: /^\/\/ PROJECT DATA — .*$/m, to: `// PROJECT DATA — ${name}, ${state}` });
{
  let s = await readFile(src("data/projects.js"), "utf8");
  s = s.replace(/^(\/\/ PROJECT DATA — .*\n)(?:\/\/ Compiled from:.*\n(?:\/\/ [^\n]*\n)*?)(\/\/\n)/m, `$1// Add projects from the ${government}'s capital plan, project pages and meeting records.\n$2`);
  s = s.replace(/export const LAST_REVIEWED = "[^"]*";/, `export const LAST_REVIEWED = "${today}";`);
  await writeFile(src("data/projects.js"), s);
}
await replaceArray("data/parks.js", "PARKS", parks, {
  re: /^\/\/ PARKS DATA — .*\n\/\/ Locations:.*\n\/\/ .*\n/m,
  to: `// PARKS DATA — ${name}, ${state}\n// Locations: © OpenStreetMap contributors (ODbL), from npm run setup on ${today}.\n// CHECK THIS LIST: add each park's neighborhood (hood), address, trails and a\n// short "about", and drop anything that isn't really public.\n`,
});
await replaceArray("data/schools.js", "SCHOOLS", schools, {
  re: /^\/\/ SCHOOLS — .*$/m,
  to: `// SCHOOLS — ${name}'s schools (from OpenStreetMap; check the list and grades), shown on the Sidewalks map and offered as`,
});
// Data that the fetch scripts below fill in; empty until then.
// Cleared first, so if a download fails the old town's data isn't left behind.
const empty = { generated: today };
await writeFile(src("data/streets.json"), JSON.stringify({ ...empty, source: "© OpenStreetMap contributors (ODbL)", streets: [] }));
await writeFile(src("data/park-outlines.json"), JSON.stringify({ ...empty, source: "© OpenStreetMap contributors (ODbL)", outlines: {} }));
await writeFile(src("data/sidewalk-streets.json"), JSON.stringify({ ...empty, source: "MassDOT Road Inventory (public domain)", segments: [] }));
await writeFile(src("data/sidewalk-totals.json"), JSON.stringify({ ...empty, both: 0, one: 0, none: 0, nodata: 0, trail: 0, private: 0 }, null, 2) + "\n");
await writeFile(src("data/watershed.json"), JSON.stringify({ generated: null, source: "", town: [], areas: [], streams: [], ponds: [] }));
await writeFile(src("data/watershed-totals.json"), JSON.stringify({ generated: null, basins: [] }, null, 2) + "\n");
await writeFile(
  src("data/watershed-notes.json"),
  JSON.stringify({ about: "Hand-written notes for the Watershed tab. basins: 10-digit USGS code -> where its water goes. waters: OpenStreetMap name -> { note, projects? }.", basins: {}, waters: {}, links: [] }, null, 2) + "\n"
);
// The old town's hand corrections don't apply to the new one.
await writeFile(
  src("data/sidewalk-overrides.json"),
  JSON.stringify({ about: "Local corrections to MassDOT's sidewalk data, applied by npm run sidewalks. trails: street name (as on the map) -> note.", trails: {} }, null, 2) + "\n"
);

// ----------------------------------------------------- 8. fetch the rest
const run = (script) => {
  console.log(`\n$ node scripts/${script}`);
  const r = spawnSync(process.execPath, [new URL(script, import.meta.url).pathname], { stdio: "inherit" });
  if (r.status !== 0) console.warn(`  ${script} failed; fix the problem and run it again on its own.`);
};
run("fetch-streets.mjs");
run("fetch-park-outlines.mjs");
if (features.sidewalks) run("fetch-sidewalks.mjs");
run("fetch-watershed.mjs");

console.log(`
Done: ${siteName} for ${name}, ${state}.

Next:
  1. npm run dev, and look around.
  2. Check src/data/parks.js and schools.js (from OpenStreetMap: fill in
     neighborhoods, addresses, trails and short descriptions).
  3. Add projects to src/data/projects.js (see "Updating project data" in README.md).${
    mapboxToken ? "" : "\n  4. Maps need a Mapbox public token: set mapboxToken in src/city.config.js."
  }
See "Start your own city" in README.md for deploying, the snow plow API and your domain.
`);
