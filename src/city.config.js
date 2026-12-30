// ---------------------------------------------------------------------------
// CITY CONFIG — everything that makes this site about one particular town.
//
// To start a site for another town, run `npm run setup -- "Town, ST"`: it
// rewrites this file and the starter data files (see "Start your own" in
// README.md). Or edit the values by hand.
//
// Plain JavaScript with no imports, because the build (vite.config.js, which
// fills in index.html) and the data scripts in scripts/ read it too.
// ---------------------------------------------------------------------------

export const CITY = {
  // Names. `government` is how the site names the local government ("City of
  // Woburn", "Town of Arlington"); the site says it isn't run by them.
  name: "Woburn",
  state: "MA",
  government: "City of Woburn",
  siteName: "Woburn Works",
  domain: "woburnworks.com",
  contactEmail: "info@woburnworks.com",

  // Map defaults: center [lat, lng] (City Hall is a good spot) and zoom.
  center: [42.4792, -71.1526],
  zoom: 13,
  // [west, south, east, north]: address search in the walk check stays inside
  // it, and "My location" outside it is refused.
  bbox: [-71.215, 42.44, -71.1, 42.535],

  // The town boundary in OpenStreetMap. The street list (snow tracker) and the
  // setup script's parks and schools are fetched inside it. Either a relation
  // id (setup fills this in from Nominatim), or null to look the boundary up by
  // `name` inside the state at `osmAdminLevel` (8 = city/town in most states).
  osmBoundary: null,
  osmAdminLevel: 8,
  // MassDOT Road Inventory town id (the `City` field, 1–351). Sidewalk data
  // only exists for Massachusetts; leave null elsewhere and turn sidewalks off.
  massdotTownId: 347,

  // Which tabs the site shows.
  features: { projects: true, parks: true, sidewalks: true, watershed: true, snow: true },

  // Snow plow tracker API (the ApiUrl output of infra/plow-api.yaml, with its
  // trailing slash). Empty: the Snow tab shows the street map and says
  // reporting isn't live yet.
  plowApiUrl: "https://fkdnp3yuxiucqvctydvuwunmrm0rcodv.lambda-url.us-east-1.on.aws/",

  // Mapbox *public* token (pk.…). Restrict it to your domain in your Mapbox
  // account; this one only works on woburnworks.com.
  mapboxToken: "pk.eyJ1IjoiZG91Z2xhcy1nci1tZWxsbyIsImEiOiJjbXczcDVneWswM3NiMnhwdHVyNzRydjRsIn0.TBRiiNqB21R0zyJL2g_eMg",
  // GoatCounter site code (https://<code>.goatcounter.com). Empty: no analytics.
  goatcounter: "douglasmello",

  // The local government's own projects page: the "data may be out of date"
  // banner sends people there.
  projectsPageUrl: "https://woburnma.gov/government/engineering/proposed-municipal-projects/",
  // Shown under "Where the data comes from" on the About tab.
  dataSources:
    "City of Woburn engineering department project listings · FY24–FY28 Capital Improvement Plan · FY27 capital budget · MassDOT project database · City Council records and local news",
  // Parks fine print: who to call about hours. Leave phone empty to drop it.
  recreation: { name: "Woburn Recreation", phone: "(781) 897-5805" },
};

// "Woburn, MA"
export const PLACE = `${CITY.name}, ${CITY.state}`;

// "City" or "Town", for sentences like "what the City is building".
export const GOV_SHORT = CITY.government.split(" of ")[0];

// Join a list into prose: ["a", "b", "c"] → "a, b and c" ("a, b, and c" with oxford).
export function joinList(items, oxford = false) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")}${oxford && items.length > 2 ? "," : ""} and ${items[items.length - 1]}`;
}

// The site's subject in a few words, following the features that are on:
// "public projects, parks, sidewalks and snow plowing".
export const FEATURE_NOUNS = joinList(
  ["public projects", CITY.features.parks && "parks", CITY.features.sidewalks && "sidewalks", CITY.features.snow && "snow plowing"].filter(Boolean)
);
