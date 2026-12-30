// Turning OpenStreetMap elements (from Overpass `out geom`) into GeoJSON
// shapes. Shared by fetch-park-outlines.mjs and fetch-watershed.mjs.

export const r5 = (n) => Math.round(n * 1e5) / 1e5;
export const pt = (g) => [r5(g.lon), r5(g.lat)];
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

export function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// OSM element → GeoJSON MultiPolygon coordinates ([[outer, ...holes], ...]).
export function polygons(el, warn = () => {}) {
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
