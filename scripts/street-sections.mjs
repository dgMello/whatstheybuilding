// Turns OpenStreetMap road ways into the street list for the snow plow tracker:
// one entry per street name, with long streets cut into sections at cross
// streets so a report only speaks for the stretch someone can actually see.
//
// Pure function (no network), used by fetch-streets.mjs.
//
// How a street is cut:
//  1. Its ways are split at every node shared with a differently named street
//     (an intersection), giving short pieces.
//  2. Each piece is placed along the street's main direction (principal axis of
//     all its points). Using position along that axis, not summed length, keeps
//     divided roads (two parallel one-way ways) from counting double.
//  3. Streets spanning more than MAX_SINGLE meters get cuts at intersections
//     near evenly spaced targets ~TARGET apart, never closer than MIN_SECTION.
//     Pieces go to the section containing their midpoint.
//  4. Each section is labeled by the cross streets at its ends: "Main St to Pine St".

const TARGET = 450; // ideal section length (m)
const MIN_SECTION = 200; // never cut closer than this (m)
const MAX_SINGLE = 600; // streets spanning less than this stay whole (m)

export const slug = (name) =>
  name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");

const r5 = (n) => Math.round(n * 1e5) / 1e5;

const ABBR = {
  street: "St", avenue: "Ave", road: "Rd", lane: "Ln", drive: "Dr", court: "Ct", place: "Pl",
  terrace: "Ter", circle: "Cir", parkway: "Pkwy", highway: "Hwy", boulevard: "Blvd", square: "Sq",
  extension: "Ext",
};
export const short = (name) => name.replace(/\b(\w+)\b/g, (w) => ABBR[w.toLowerCase()] || w);

export function buildStreets(elements) {
  const ways = elements.filter((w) => w.type === "way" && w.geometry?.length >= 2 && w.nodes?.length === w.geometry.length);

  // Which street names touch each node, to find intersections.
  const namesAt = new Map();
  for (const w of ways) {
    const name = w.tags.name.trim();
    w.nodes.forEach((n) => {
      if (!namesAt.has(n)) namesAt.set(n, new Set());
      namesAt.get(n).add(name);
    });
  }

  const byId = new Map();
  for (const w of ways) {
    const name = w.tags.name.trim();
    const id = slug(name);
    if (!id) continue;
    const s = byId.get(id) || { id, name, ways: [] };
    s.ways.push(w);
    byId.set(id, s);
  }

  const streets = [];
  for (const s of byId.values()) {
    streets.push({ id: s.id, name: s.name, sections: sectionsFor(s, namesAt) });
  }
  return streets.sort((a, b) => a.name.localeCompare(b.name));
}

function sectionsFor(street, namesAt) {
  // Local flat frame in meters around the street.
  const all = street.ways.flatMap((w) => w.geometry);
  const lat0 = all.reduce((t, p) => t + p.lat, 0) / all.length;
  const lon0 = all.reduce((t, p) => t + p.lon, 0) / all.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xy = (p) => [(p.lon - lon0) * k * 111320, (p.lat - lat0) * 111320];

  // Principal axis: the street's main direction.
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of all) {
    const [x, y] = xy(p);
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
  }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const along = (p) => {
    const [x, y] = xy(p);
    return x * Math.cos(th) + y * Math.sin(th);
  };

  // Cross streets: nodes this street shares with a differently named street.
  const crossName = (n) => [...(namesAt.get(n) || [])].filter((nm) => nm !== street.name).sort()[0];
  const crosses = [];
  // Split each way into pieces at intersections.
  const pieces = [];
  for (const w of street.ways) {
    let cur = [];
    w.nodes.forEach((n, i) => {
      const g = w.geometry[i];
      cur.push(g);
      const cross = crossName(n);
      if (cross) crosses.push({ t: along(g), name: cross });
      if (cross && i > 0 && i < w.nodes.length - 1) {
        pieces.push(cur);
        cur = [g];
      }
    });
    if (cur.length >= 2) pieces.push(cur);
  }

  const ts = all.map(along);
  const tMin = Math.min(...ts), tMax = Math.max(...ts);
  const span = tMax - tMin;
  const line = (piece) => piece.map((p) => [r5(p.lon), r5(p.lat)]);

  if (span <= MAX_SINGLE) {
    return [{ id: street.id, label: "", lines: pieces.map(line) }];
  }

  // Cut at the intersection nearest each evenly spaced target.
  const n = Math.max(2, Math.round(span / TARGET));
  const crossTs = [...new Set(crosses.map((c) => Math.round(c.t)))].sort((a, b) => a - b);
  const cuts = [];
  for (let i = 1; i < n; i++) {
    const ideal = tMin + (i * span) / n;
    const prev = cuts.length ? cuts[cuts.length - 1] : tMin;
    const options = crossTs.filter((t) => t - prev >= MIN_SECTION && tMax - t >= MIN_SECTION);
    if (!options.length) continue;
    const best = options.reduce((a, b) => (Math.abs(b - ideal) < Math.abs(a - ideal) ? b : a));
    if (Math.abs(best - ideal) <= span / n / 2) cuts.push(best);
  }
  if (!cuts.length) return [{ id: street.id, label: "", lines: pieces.map(line) }];

  const bounds = [tMin, ...cuts, tMax];
  const sections = bounds.slice(1).map(() => []);
  for (const piece of pieces) {
    const mid = (along(piece[0]) + along(piece[piece.length - 1])) / 2;
    const i = Math.min(sections.length - 1, bounds.findIndex((b, j) => j > 0 && mid <= b) - 1);
    sections[Math.max(0, i)].push(line(piece));
  }

  // Name each section by the cross streets at its two ends.
  const base = street.id.slice(0, 54).replace(/-+$/, "");
  const out = [];
  sections.forEach((lines, i) => {
    if (!lines.length) return;
    const lo = bounds[i] - 1, hi = bounds[i + 1] + 1;
    const inside = crosses.filter((c) => c.t >= lo && c.t <= hi).sort((a, b) => a.t - b.t);
    const first = inside[0]?.name, last = inside[inside.length - 1]?.name;
    const label =
      first && last && first !== last ? `${short(first)} to ${short(last)}` : first ? `near ${short(first)}` : `part ${i + 1}`;
    out.push({ id: `${base}--${out.length + 1}`, label, lines });
  });
  // Two sections can end up with the same label (a street crossing the same
  // road twice); add the part number so they stay distinguishable.
  const counts = out.reduce((m, s) => m.set(s.label, (m.get(s.label) || 0) + 1), new Map());
  out.forEach((s, i) => {
    if (counts.get(s.label) > 1) s.label += ` (part ${i + 1})`;
  });
  return out;
}
