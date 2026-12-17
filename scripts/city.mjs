// Shared by the data scripts: the city config, plus the Overpass snippet that
// selects the town's area as `.city`.
import { CITY } from "../src/city.config.js";

export { CITY };

// US state names by postal code, for the Overpass state area.
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
export const stateName = (code) => STATES[code?.toUpperCase()];

// Overpass QL that leaves the town's area in the `.city` set.
export function cityArea(city = CITY) {
  if (city.osmBoundary) return `rel(${city.osmBoundary});\nmap_to_area->.city;`;
  const state = stateName(city.state);
  if (!state) throw new Error(`Unknown state "${city.state}" in city.config.js; set osmBoundary to the town's OSM relation id instead.`);
  // Searched inside the state so a same-named town elsewhere can't match.
  return `area["name"="${state}"]["admin_level"="4"]->.st;
rel["boundary"="administrative"]["admin_level"="${city.osmAdminLevel || 8}"]["name"="${city.name}"](area.st);
map_to_area->.city;`;
}

export const userAgent = (what) => `${CITY.domain || CITY.siteName} ${what}`;
