// ---------------------------------------------------------------------------
// WALK CHECK — "can I walk from here to there on sidewalks?"
//
// A walking route comes from the Mapbox Directions API (walking profile). The
// route is then matched, every few meters, to the nearest MassDOT street
// segment in sidewalk-streets.json, so each stretch of the walk gets that
// street's sidewalk coverage. A stretch far from any street is a path (a park
// path, a school driveway, a cut-through). Addresses are looked up with the
// Mapbox Geocoding API. Nothing about the walk is stored by the site;
// the start and end points go to Mapbox to get the route.
// ---------------------------------------------------------------------------
import { MAPBOX_TOKEN } from "../components/mapboxToken.js";
import { CITY, PLACE } from "../city.config.js";

// How a stretch that isn't along any MassDOT street is shown.
export const PATH_STYLE = { label: "Path or walkway", color: "#5B7FA6" };

const SAMPLE_M = 8; // route is checked every this many meters
const MATCH_M = 22; // a street within this distance is the one being walked along
const MIN_STRETCH_M = 30; // shorter stretches (mostly intersections) fold into their neighbors
const CELL_M = 60;
export const CITY_BBOX = CITY.bbox;

// ---- local flat coordinates in meters, good enough at city scale ----
const LAT0 = 42.48, LNG0 = -71.15;
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110540;
const xy = ([lng, lat]) => [(lng - LNG0) * KX, (lat - LAT0) * KY];
const lnglat = ([x, y]) => [x / KX + LNG0, y / KY + LAT0];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function nearestOnPiece(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// Grid of street pieces, built once.
let INDEX = null;
function index(segments) {
  if (INDEX?.segments === segments) return INDEX;
  const grid = new Map();
  for (const seg of segments)
    for (const line of seg.lines)
      for (let i = 1; i < line.length; i++) {
        const a = xy(line[i - 1]), b = xy(line[i]);
        const piece = { a, b, seg, dir: Math.atan2(b[1] - a[1], b[0] - a[0]) };
        const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])].map((v) => Math.floor(v / CELL_M));
        const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])].map((v) => Math.floor(v / CELL_M));
        for (let cx = x0; cx <= x1; cx++)
          for (let cy = y0; cy <= y1; cy++) {
            const k = `${cx},${cy}`;
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(piece);
          }
      }
  return (INDEX = { segments, grid });
}

// The street being walked along at p, heading `dir` (radians): the nearest
// piece, preferring ones running the same way, so a cross street at an
// intersection doesn't win.
function streetAt(p, dir, idx) {
  const cx = Math.floor(p[0] / CELL_M), cy = Math.floor(p[1] / CELL_M);
  let best = null, bestScore = Infinity;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const piece of idx.grid.get(`${cx + i},${cy + j}`) || []) {
        const d = nearestOnPiece(p, piece.a, piece.b);
        if (d > MATCH_M) continue;
        const turn = Math.abs(Math.sin(piece.dir - dir)); // 0 = parallel, 1 = crossing
        const score = d + turn * 14;
        if (score < bestScore) (bestScore = score), (best = piece.seg);
      }
  return best;
}

const keyOf = (seg) => (seg ? `${seg.street}|${seg.cov}` : "path");

/**
 * Splits a route (array of [lng, lat]) into stretches by sidewalk coverage.
 * Returns { meters, stretches: [{ cov, street, priv, art, meters, coords }], totals: { cov: meters } }.
 * cov is a COVERAGE key, or "path" when no street is near.
 */
export function analyzeRoute(coords, segments) {
  const idx = index(segments);
  const pts = coords.map(xy);
  // Points every SAMPLE_M meters along the route.
  const samples = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = dist(a, b);
    if (!len) continue;
    const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const n = Math.max(1, Math.ceil(len / SAMPLE_M));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      samples.push({ p: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], dir, m: len / n });
    }
  }
  if (pts.length) samples.push({ p: pts[pts.length - 1], dir: 0, m: 0 });

  // Runs of samples on the same street with the same coverage.
  let runs = [];
  for (const s of samples) {
    const seg = streetAt(s.p, s.dir, idx);
    const k = keyOf(seg);
    const last = runs[runs.length - 1];
    if (last && last.key === k) last.samples.push(s), (last.meters += s.m);
    else runs.push({ key: k, seg, samples: [s], meters: s.m });
  }
  // Fold short runs into a neighbor (the longer one), then re-join equal neighbors.
  for (let changed = true; changed && runs.length > 1; ) {
    changed = false;
    const i = runs.findIndex((r) => r.meters < MIN_STRETCH_M);
    if (i < 0) break;
    const prev = runs[i - 1], next = runs[i + 1];
    const into = !prev ? next : !next ? prev : prev.meters >= next.meters ? prev : next;
    if (into === prev) prev.samples.push(...runs[i].samples), (prev.meters += runs[i].meters);
    else next.samples.unshift(...runs[i].samples), (next.meters += runs[i].meters);
    runs.splice(i, 1);
    const joined = [];
    for (const r of runs) {
      const last = joined[joined.length - 1];
      if (last && last.key === r.key) last.samples.push(...r.samples), (last.meters += r.meters);
      else joined.push(r);
    }
    runs = joined;
    changed = true;
  }

  const stretches = runs.map((r, i) => {
    const line = r.samples.map((s) => lnglat(s.p));
    const nextFirst = runs[i + 1]?.samples[0];
    if (nextFirst) line.push(lnglat(nextFirst.p)); // no gaps between drawn stretches
    return {
      cov: r.seg ? r.seg.cov : "path",
      street: r.seg?.street || null,
      priv: !!r.seg?.priv,
      art: !!r.seg?.art,
      meters: r.meters,
      coords: line,
    };
  });
  const totals = {};
  for (const s of stretches) totals[s.cov] = (totals[s.cov] || 0) + s.meters;
  return { meters: stretches.reduce((t, s) => t + s.meters, 0), stretches, totals };
}

// A plain-English verdict on a walk.
export function verdict(a) {
  const none = a.totals.none || 0;
  const unknown = (a.totals.nodata || 0) + (a.totals.highway || 0);
  const busyNone = a.stretches.filter((s) => s.cov === "none" && s.art).reduce((t, s) => t + s.meters, 0);
  if (none < 15 && unknown < 60) return { tone: "good", text: "Sidewalks the whole way" };
  if (none < 150 && busyNone < 50) return { tone: "ok", text: `Mostly sidewalks, with ${fmtDistance(none)} without` };
  return {
    tone: "bad",
    text: `${fmtDistance(none)} of this walk has no sidewalk${busyNone >= 50 ? `, ${fmtDistance(busyNone)} of it on a busy road` : ""}`,
  };
}

export const fmtDistance = (m) => (m < 160 ? `${Math.round(m * 3.281 / 10) * 10} ft` : `${(m / 1609.34).toFixed(m < 16093 ? 2 : 1)} mi`);
export const fmtMinutes = (sec) => `${Math.max(1, Math.round(sec / 60))} min`;

// ---- Mapbox requests ----

export async function walkingRoutes(from, to, signal) {
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/walking/${from.join(",")};${to.join(",")}` +
    `?geometries=geojson&overview=full&alternatives=true&access_token=${MAPBOX_TOKEN}`;
  const res = await fetch(url, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.code !== "Ok") throw new Error(data.message || "No walking route found.");
  return data.routes.map((r) => ({ coords: r.geometry.coordinates, meters: r.distance, seconds: r.duration }));
}

// Address search, limited to the town and its edges.
export async function searchAddress(q, signal) {
  const query = /,/.test(q) ? q : `${q}, ${PLACE}`;
  const params = new URLSearchParams({
    q: query,
    bbox: CITY_BBOX.join(","),
    proximity: `${LNG0},${LAT0}`,
    types: "address,street",
    country: "us",
    limit: "5",
    access_token: MAPBOX_TOKEN,
  });
  const res = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`, { signal });
  if (!res.ok) throw new Error("Address search isn't working right now.");
  const data = await res.json();
  return data.features.map((f) => ({
    label: f.properties.name_preferred || f.properties.name,
    detail: f.properties.place_formatted,
    coords: f.geometry.coordinates,
  }));
}
