// WATERSHED DATA — labels, colors and lookups for the Watershed tab.
// Shapes come from watershed.json (npm run watershed); the hand-written notes
// are in watershed-notes.json.

import TOTALS from "./watershed-totals.json";
import NOTES from "./watershed-notes.json";

export const WBD_URL = "https://www.usgs.gov/national-hydrography/watershed-boundary-dataset";

// Largest share of town first: the first one is "the" watershed in headings.
const COLORS = ["#2B7A9B", "#B5762A", "#7A5BA6", "#4F8A3C", "#A6476B"];
export const BASINS = TOTALS.basins.map((b, i) => ({ ...b, color: COLORS[i % COLORS.length], note: NOTES.basins[b.huc10] }));
export const basinOf = (huc) => BASINS.find((b) => b.huc10 === huc?.slice(0, 10));
export const waterNote = (name) => NOTES.waters[name];
export const LINKS = NOTES.links;

// "83%", but never "0%" or a "100%" that isn't quite.
export function fmtShare(p) {
  if (p < 1) return "under 1%";
  if (p > 99 && p < 100) return "over 99%";
  return `${Math.round(p)}%`;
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

// The drainage area a [lng, lat] point sits in, or undefined off the map.
export const areaAt = (p, areas) =>
  areas.find((a) => a.shape.some(([outer, ...holes]) => inside(p, outer) && !holes.some((h) => inside(p, h))));
