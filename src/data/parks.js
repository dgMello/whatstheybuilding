// ---------------------------------------------------------------------------
// PARKS DATA — Woburn, MA
// Locations: © OpenStreetMap contributors (ODbL). Details: Woburn Recreation
// Dept. Last reviewed Dec 2026.
//
// Each park has `coords: [lat, lng]` for its map dot and, for larger parks, an
// optional `bbox: [south, north, west, east]` that the map shades as an
// approximate outline, plus an optional `angle` (degrees clockwise) that turns
// that rectangle around its center to follow parks that run on a diagonal.
// Easiest to set both with pin edit mode (see README).
//
// `osm` names the park's shape in OpenStreetMap ("way/123" or "relation/456", or
// an array when the park is drawn in pieces). `npm run parks` downloads those
// shapes into park-outlines.json, and the map draws the real outline instead of
// the bbox. The bbox is only a fallback for parks without an OSM shape.
//
// `projects` lists ids from PROJECTS (projects.js) about this park: the park
// card shows their live phase and links to them, so "what's changing" stays in
// one place and never goes stale here.
// ---------------------------------------------------------------------------

export const PARK_TYPES = {
  park: { label: "Park", color: "#2F8F4E" },
  field: { label: "Athletic field", color: "#2F8F4E" },
  green: { label: "Town green", color: "#7DB36A" },
  conservation: { label: "Conservation land", color: "#5E8C4A" },
  coming: { label: "New park (opening in stages)", color: "#E8A33D" },
};

// Filter chips: "conservation" matches the park type, the rest match amenities.
export const PARK_FILTERS = ["all", "playground", "splash pad", "pool", "trails", "fields", "courts", "conservation"];

export function matchesFilter(park, filter) {
  if (filter === "all") return true;
  if (filter === "conservation") return park.type === "conservation";
  return park.amenities.includes(filter);
}

export const PARKS = [
  {
    id: "horn-pond",
    name: "Horn Pond Conservation Area",
    type: "conservation",
    hood: "Horn Pond",
    coords: [42.4665, -71.1571],
    osm: "way/99284253",
    bbox: [42.4626, 42.4765, -71.1709, -71.1487], // [south, north, west, east]
    address: "Lake Ave & Arlington Rd",
    amenities: ["trails", "paddling", "fitness"],
    about:
      "Woburn's signature open space: a glacial pond inside roughly 500 acres of conservation land, less than a mile from downtown. The 2.2-mile perimeter road is closed to cars and open to walkers and cyclists, wooded trails climb the surrounding hills, and some shoreline trails have exercise stations. Kayaking and canoeing in summer.",
    projects: [6],
  },
  {
    id: "library-park",
    name: "Library Park",
    type: "park",
    hood: "Downtown",
    coords: [42.4803, -71.1562],
    osm: "way/29830109",
    bbox: [42.479, 42.4814, -71.1579, -71.1548], // [south, north, west, east]
    address: "Harrison Ave (behind the Public Library)",
    amenities: ["playground", "courts", "fields", "pickleball"],
    about:
      "Downtown's main athletic complex, behind the library and across from the Police Station. Home field for Woburn Memorial High School softball and the Woburn Men's Softball League, plus tennis and basketball courts and four dedicated outdoor pickleball courts.",
    projects: [14],
  },
  {
    id: "game-time-park",
    name: "Game Time Park",
    type: "park",
    hood: "Downtown",
    coords: [42.4817, -71.1573],
    osm: "way/29871077",
    address: "Harrison Ave, by the Police Station (25 Harrison Ave)",
    amenities: ["playground"],
    about:
      "Playground next to the Woburn Police Station at the north end of Library Park.",
  },
  {
    id: "woburn-common",
    name: "Woburn Common",
    type: "green",
    hood: "Downtown",
    coords: [42.4796, -71.1524],
    osm: "way/29834922",
    bbox: [42.4793, 42.4799, -71.1529, -71.152], // [south, north, west, east]
    address: "Main St & Common St, across from City Hall",
    amenities: ["events"],
    about:
      "The historic town green in the center of downtown, across from City Hall (10 Common St).",
  },
  {
    id: "center-pocket-park",
    name: "Woburn Center Pocket Park",
    type: "green",
    hood: "Downtown",
    coords: [42.48154, -71.15099],
    osm: "way/1429933649",
    address: "Main St, Woburn Center",
    amenities: ["seating"],
    about:
      "Small pocket park on Main Street in Woburn Center.",
  },
  {
    id: "clapp-park",
    name: "Clapp Park & Flemming Field",
    type: "park",
    hood: "Woburn Highlands",
    coords: [42.4705, -71.153],
    osm: "way/310668000",
    bbox: [42.4699, 42.4712, -71.154, -71.1518], // [south, north, west, east]
    address: "Hudson St",
    amenities: ["splash pad", "playground", "fields"],
    about:
      "Neighborhood park with a spray park, a playground and Flemming Field next door.",
    hours: "Spray park: Memorial Day – Labor Day, 9:30am–6:30pm, weather permitting.",
  },
  {
    id: "green-street-park",
    name: "Green Street Park & Spray Park",
    type: "park",
    hood: "East Woburn",
    coords: [42.4764, -71.141],
    osm: "way/814644296",
    bbox: [42.4759, 42.4769, -71.1419, -71.1399], // [south, north, west, east]
    address: "Green St, in front of Shamrock Elementary (60 Green St)",
    amenities: ["splash pad", "playground", "skate park"],
    about:
      "Park and playground on Green Street in front of Shamrock Elementary. The old Cox Pool here was replaced with a splash pad and ADA-accessible restrooms (opened June 2025), and part of the former pool site is now a skateboard park.",
    projects: [10],
  },
  {
    id: "leland-park",
    name: "Leland Park",
    type: "park",
    hood: "Montvale",
    coords: [42.4767, -71.1239],
    osm: "way/29830905",
    bbox: [42.4756, 42.4778, -71.1256, -71.1222], // [south, north, west, east]
    address: "87 Central St",
    amenities: ["playground", "fields"],
    about:
      "East-side park with a playground and fields. Home base for many of Woburn Rec's summer morning programs (arts & crafts, street hockey, softball clinics).",
  },
  {
    id: "weafer-park",
    name: "Weafer Park & Forest Park",
    type: "park",
    hood: "Central Square",
    coords: [42.49779, -71.15219],
    osm: "relation/5558907",
    bbox: [42.4958, 42.4999, -71.1559, -71.1486], // [south, north, west, east]
    address: "40 Forest Park Rd",
    amenities: ["playground", "fields", "trails"],
    about:
      "Large park with fields and a playground. The Forest Park hiking trails start from Top Field at Weafer Park.",
  },
  {
    id: "ferullo-field",
    name: "Ferullo Field & Schelzi Pool",
    type: "park",
    hood: "North Woburn",
    coords: [42.5071, -71.1588],
    osm: "way/29830302",
    bbox: [42.5056, 42.5087, -71.1603, -71.1573], // [south, north, west, east]
    address: "875 Main St",
    amenities: ["pool", "playground", "fields"],
    about:
      "North Woburn's main park, with fields, a playground and the Rocco Schelzi Pool on Main Street between Ferullo Field and St. Anthony's Church.",
    hours: "Schelzi Pool (recent summers): weekdays 10am–7pm; Sat noon–7pm; Sun noon–5pm. Check with Recreation for the current season.",
  },
  {
    id: "kiwanis-park",
    name: "Kiwanis Park",
    type: "park",
    hood: "North Woburn",
    coords: [42.5023, -71.1582],
    osm: "way/29818459",
    address: "Main St, North Woburn",
    amenities: [],
    about:
      "Neighborhood park in North Woburn.",
  },
  {
    id: "ryan-park",
    name: "Ryan Park",
    type: "park",
    hood: "Shakerhill",
    coords: [42.4615, -71.2014],
    osm: "way/29862578",
    bbox: [42.461, 42.4621, -71.2023, -71.2005], // [south, north, west, east]
    address: "Russell St",
    amenities: ["playground", "fields"],
    about:
      "Field and playground on Russell Street at the far west edge of the city (listed by Woburn Rec as Ryan Field).",
  },
  {
    id: "gonsalves-field",
    name: "Gonsalves Field",
    type: "field",
    hood: "Cummingsville",
    coords: [42.4785, -71.1726],
    osm: "way/29871445",
    bbox: [42.4771, 42.4798, -71.1739, -71.1717], // [south, north, west, east]
    address: "Cummingsville",
    amenities: ["fields"],
    about:
      "Athletic field in Cummingsville.",
  },
  {
    id: "johnson-park",
    name: "Johnson Park",
    type: "park",
    hood: "Cummingsville",
    coords: [42.4828, -71.1748],
    osm: "way/29830346",
    address: "Cummingsville",
    amenities: [],
    about:
      "Small neighborhood park in Cummingsville.",
  },
  {
    id: "hurld-park",
    name: "Hurld Park",
    type: "coming",
    hood: "Cummingsville",
    coords: [42.485, -71.1681],
    osm: "way/590579650",
    bbox: [42.4838, 42.4863, -71.1699, -71.1661], // [south, north, west, east]
    address: "75 Bedford Rd",
    amenities: ["playground", "splash pad", "courts", "trails"],
    about:
      "New park being built in stages on the old Hurld School site. The playground and walking path are open; plans for the rest call for shady gathering spaces, a splash pad, basketball court, open lawn, and a restored stream, wetland and floodplain area. Parts of the park are still closed for construction.",
    hours: "Playground: weekdays 3pm to dusk; weekends dawn to dusk.",
    projects: [15],
  },
  {
    id: "sisitzky-park",
    name: "Sisitzky Park",
    type: "park",
    hood: "Walnut Hill",
    coords: [42.49742, -71.12648],
    osm: "way/748650303",
    address: "Walnut Hill",
    amenities: [],
    about:
      "Small neighborhood park in Walnut Hill.",
  },
  {
    id: "wyman-green",
    name: "Wyman Green",
    type: "green",
    hood: "Central Square",
    coords: [42.492, -71.1546],
    osm: "way/808882562",
    address: "Central Square",
    amenities: [],
    about:
      "Neighborhood green near the Middlesex Canal path.",
  },
  {
    id: "memorial-square",
    name: "Memorial Square",
    type: "green",
    hood: "Central Square",
    coords: [42.4876, -71.1422],
    osm: "way/29868565",
    address: "Central Square",
    amenities: ["memorial"],
    about:
      "Memorial green in east-central Woburn.",
  },
  {
    id: "rag-rock",
    name: "Rag Rock Conservation Area",
    type: "conservation",
    hood: "Cummingsville",
    coords: [42.4817, -71.1617],
    osm: "way/29818474",
    bbox: [42.48, 42.4834, -71.1632, -71.1601], // [south, north, west, east]
    address: "West of downtown",
    amenities: ["trails"],
    about:
      "Wooded rocky hill just west of downtown with short hiking trails.",
  },
  {
    id: "woburn-parkway",
    name: "Woburn Parkway",
    type: "conservation",
    hood: "Horn Pond",
    coords: [42.4752, -71.16],
    osm: "way/29831035",
    bbox: [42.4736, 42.4768, -71.1604, -71.1597], // [south, north, west, east]
    address: "Woburn Pkwy",
    amenities: ["trails"],
    about:
      "Wooded strip connecting downtown toward Horn Pond.",
  },
  {
    id: "shaker-glen",
    name: "Shaker Glen Conservation Area",
    type: "conservation",
    hood: "Shakerhill",
    coords: [42.4627, -71.1847],
    osm: "way/29859084",
    bbox: [42.46, 42.4636, -71.1881, -71.1826], // [south, north, west, east]
    address: "Summit St entrance; 187 Cambridge Rd",
    amenities: ["trails"],
    about:
      "Hiking trails through woods and wetland in southwest Woburn. Trail map available from Woburn Rec.",
    projects: [5],
  },
  {
    id: "battle-road-woodlands",
    name: "Battle Road Woodlands",
    type: "conservation",
    hood: "Shakerhill",
    coords: [42.4682, -71.1839],
    osm: "way/29818908",
    bbox: [42.466, 42.4704, -71.1875, -71.18], // [south, north, west, east]
    address: "Entrance on Briscoe St",
    amenities: ["trails"],
    about:
      "Woodland hiking trail in west Woburn. Trail map available from Woburn Rec.",
  },
  {
    id: "whispering-hill",
    name: "Whispering Hill Woods",
    type: "conservation",
    hood: "Cummingsville",
    coords: [42.47437, -71.19132],
    osm: "relation/17089574",
    bbox: [42.4722, 42.4776, -71.1929, -71.1834], // [south, north, west, east]
    address: "West Woburn",
    amenities: ["trails"],
    about:
      "One of the largest wooded parcels in west Woburn.",
  },
  {
    id: "quail-run",
    name: "Quail Run",
    type: "conservation",
    hood: "Cummingsville",
    coords: [42.471, -71.191],
    osm: ["way/29883331", "way/99444441"],
    bbox: [42.4697, 42.4723, -71.1925, -71.1899], // [south, north, west, east]
    address: "West Woburn",
    amenities: [],
    about:
      "Conservation parcel next to Whispering Hill Woods.",
  },
  {
    id: "loves-lane",
    name: "Loves Lane Conservation Area",
    type: "conservation",
    hood: "Shakerhill",
    coords: [42.4577, -71.1734],
    osm: "way/29830399",
    bbox: [42.4567, 42.4587, -71.1744, -71.1726], // [south, north, west, east]
    address: "Loves Ln",
    amenities: [],
    about:
      "Conservation land near the Winchester line, south of Horn Pond.",
  },
  {
    id: "cranberry-bog",
    name: "Cranberry Bog Conservation Area",
    type: "conservation",
    hood: "Walnut Hill",
    coords: [42.4886, -71.1239],
    osm: "way/29838649",
    bbox: [42.4862, 42.4916, -71.1258, -71.1203], // [south, north, west, east]
    address: "East Woburn",
    amenities: [],
    about:
      "Wetland conservation area in east Woburn.",
  },
  {
    id: "aberjona-trail",
    name: "Aberjona Nature Trail",
    type: "conservation",
    hood: "Walnut Hill",
    coords: [42.4948, -71.1301],
    osm: "way/1467708393",
    bbox: [42.4928, 42.4967, -71.1328, -71.1287], // [south, north, west, east]
    address: "Walnut Hill",
    amenities: ["trails"],
    about:
      "Nature trail along the Aberjona River corridor.",
  },
  {
    id: "school-street-land",
    name: "School Street Land",
    type: "conservation",
    hood: "Mishawum",
    coords: [42.504, -71.1431],
    osm: "way/29743578",
    bbox: [42.5028, 42.5051, -71.1457, -71.1411], // [south, north, west, east]
    address: "School St",
    amenities: [],
    about:
      "Wooded conservation parcel in Mishawum.",
  },
];
