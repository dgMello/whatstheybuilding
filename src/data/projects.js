// ---------------------------------------------------------------------------
// PROJECT DATA — Woburn, MA
// Compiled from: City of Woburn engineering page, FY24–FY28 Capital
// Improvement Plan, FY27 capital budget, MassDOT project listings.
//
// This file is the "database". Update it weekly by hand.
//
// Each project may have a `links` array of { label, url } pointing residents
// to the original source — city pages, council minutes, MassDOT listings,
// news articles. Shown under "Learn more" in the expanded project card.
//
// Two more links are generated automatically (see projectLinks below), so
// they never need hand-curating and always point at current information:
//   - `massdotProject`: MassDOT project file number → mass.gov search for it
//   - `newsQuery`: search terms → live Google News results for the project
// ---------------------------------------------------------------------------

export const PHASES = ["Planning", "Design", "Construction", "Complete"];
export const PHASE_COLORS = ["#8A8F98", "#2B5D8C", "#E8630A", "#1F7A5C"];
export const CATEGORIES = ["All", "Roads & Bridges", "Water & Sewer", "Parks & Climate"];

// Map center (Woburn City Hall) and default zoom for the Leaflet map.
export const WOBURN_CENTER = [42.4792, -71.1526];
export const WOBURN_ZOOM = 13;

// Each project has `coords: [lat, lng]` for its map marker, or `coords: null`
// for citywide programs (listed in a "Citywide" panel on the map instead).
// Most are approximate, placed from the street address or landmark named in
// public documents — refine them as better locations are confirmed.

export const PROJECTS = [
  {
    id: 1,
    name: "PFAS Water Treatment Plant Upgrade",
    agency: "City DPW",
    category: "Water & Sewer",
    phase: 2,
    cost: "$22,000,000",
    location: "Water Treatment Plant",
    coords: [42.4735, -71.1590], // Horn Pond Water Treatment Plant (5 Cove St)
    plain:
      "The city's biggest project: rebuilding the water treatment plant to remove PFAS ('forever chemicals') from Woburn's drinking water. Site work began March 2025 after the construction contract was awarded.",
    updates: [
      { date: "Mar 2025", sort: 20250301, text: "Construction contract awarded; site work begins" },
      { date: "2024", sort: 20240601, text: "$2M in ARPA funds appropriated for design" },
    ],
    links: [],
    newsQuery: "Woburn water treatment plant PFAS",
    funding: "Water/sewer debt + ARPA funds",
  },
  {
    id: 2,
    name: "I-95 Northbound Lane Expansion",
    agency: "MassDOT",
    category: "Roads & Bridges",
    phase: 0,
    cost: "TBD",
    location: "I-95 between I-93 interchange and North Ave (Wakefield) exit",
    coords: [42.5225, -71.1200], // I-95 NB east of the I-93 interchange
    plain:
      "A state project to add a northbound travel lane on I-95. Still in early planning — no construction date yet, but expect long-term highway work when it starts.",
    updates: [{ date: "2026", sort: 20260101, text: "Project in planning stages at MassDOT" }],
    massdotProject: "609527",
    links: [
      { label: "MassDOT design public hearing (Apr 2026)", url: "https://www.mass.gov/event/reading-stoneham-and-wakefield-improvements-on-i-95-northbound-04-09-2026" },
    ],
    newsQuery: "I-95 northbound lane Woburn Wakefield",
    funding: "State (MassDOT)",
  },
  {
    id: 3,
    name: "Bedford Rd / Cambridge Rd Traffic Signal",
    agency: "MassDOT",
    category: "Roads & Bridges",
    phase: 1,
    cost: "State TIP funded",
    location: "Bedford Rd & Cambridge Rd intersection",
    coords: [42.4935, -71.1795], // Cambridge Rd (Rte 3) / Bedford Rd / S. Bedford St
    plain:
      "A new traffic signal and intersection improvements at Bedford and Cambridge Roads. Design is progressing toward the 75% milestone under the state Transportation Improvement Plan.",
    updates: [{ date: "2026", sort: 20260201, text: "Progressing toward 75% design" }],
    massdotProject: "608067",
    links: [
      { label: "MassDOT design public hearing (Mar 2024)", url: "https://www.mass.gov/event/woburn-and-burlington-intersection-reconstruction-at-route-3-bedford-road-and-south-bedford-street-03-27-2024" },
    ],
    newsQuery: "Woburn Bedford Road Cambridge Road intersection",
    funding: "State TIP",
  },
  {
    id: 4,
    name: "New Boston Street Bridge",
    agency: "City Engineering",
    category: "Roads & Bridges",
    phase: 2,
    cost: "$238,000 (FY27 phase)",
    location: "New Boston St, North Woburn",
    coords: [42.5215, -71.1420], // New Boston St bridge over the MBTA, by Anderson RTC
    plain:
      "Continued work around the New Boston Street bridge site, reconnecting a key industrial-area route. The FY27 capital budget adds $238K for ongoing site work.",
    updates: [
      { date: "Jun 2026", sort: 20260615, text: "FY27 capital budget approves $238K for continued work" },
    ],
    links: [],
    newsQuery: "Woburn New Boston Street bridge",
    funding: "City capital budget",
  },
  {
    id: 5,
    name: "Shaker Glen Environmental Park",
    agency: "City Engineering",
    category: "Parks & Climate",
    phase: 1,
    cost: "$2,000,000 (construction grant)",
    location: "Shaker Glen area",
    coords: [42.4855, -71.1640], // 187 Cambridge Rd
    plain:
      "A flood-resilience and open-space project turning the Shaker Glen area into an environmental park. Currently in design and permitting, with a 60% conceptual plan and alternatives on the table.",
    updates: [
      { date: "2026", sort: 20260110, text: "In design and permitting; 60% conceptual plan" },
      { date: "Apr 2024", sort: 20240401, text: "Public meeting held; preliminary concepts shared" },
    ],
    links: [],
    newsQuery: "Woburn Shaker Glen",
    funding: "$236K design grant + $2M construction grant",
  },
  {
    id: 6,
    name: "Horn Pond Fish Ladder",
    agency: "City Engineering",
    category: "Parks & Climate",
    phase: 1,
    cost: "$900,000",
    location: "Horn Pond",
    coords: [42.4728, -71.1540], // Scalley Dam at the Horn Pond outlet
    plain:
      "A fish ladder at Horn Pond so migrating fish like herring can pass the dam — part of the city's climate-resiliency work. Design funded by a $183K grant; $900K secured for construction.",
    updates: [{ date: "FY24", sort: 20240201, text: "Design phase funded; construction grant secured" }],
    links: [],
    newsQuery: "Woburn Horn Pond fish ladder",
    funding: "State grants",
  },
  {
    id: 7,
    name: "North Woburn Trunk Sewer Rehab",
    agency: "City DPW",
    category: "Water & Sewer",
    phase: 2,
    cost: "$4,000,000",
    location: "North Woburn",
    coords: [42.5030, -71.1480], // North Woburn
    plain:
      "Repairing and relining the aging 'North Woburn Trunk' sewer line to cut groundwater leaking into the system — which lowers what Woburn pays the MWRA every year.",
    updates: [
      { date: "FY25", sort: 20250101, text: "Construction phase begins (~$4M)" },
      { date: "FY24", sort: 20240115, text: "$555K design work completed" },
    ],
    links: [],
    newsQuery: "North Woburn sewer",
    funding: "MWRA grants + interest-free loans",
  },
  {
    id: 8,
    name: "FY27 Street Paving & Sidewalks",
    agency: "City DPW",
    category: "Roads & Bridges",
    phase: 2,
    cost: "$1,920,000",
    location: "Citywide",
    coords: null, // citywide
    plain:
      "This year's road repaving and sidewalk replacement program: $1.67M in state Chapter 90 money plus $250K in city funds, with another $50K for ADA-compliant curb ramps.",
    updates: [{ date: "Jun 2026", sort: 20260616, text: "City Council approves FY27 capital budget" }],
    links: [],
    newsQuery: "Woburn street paving sidewalks",
    funding: "Chapter 90 (state) + city free cash",
  },
  {
    id: 9,
    name: "Stormwater MS4 Compliance Work",
    agency: "City Engineering",
    category: "Water & Sewer",
    phase: 2,
    cost: "Ongoing",
    location: "Citywide",
    coords: null, // citywide
    plain:
      "Ongoing drainage and stormwater upgrades required under the federal MS4 permit — catch basins, outfalls, and water-quality work. Field work resumes Spring 2026.",
    updates: [{ date: "Spring 2026", sort: 20260401, text: "Work resumes after winter pause" }],
    links: [],
    newsQuery: "Woburn stormwater drainage",
    funding: "City operating + capital funds",
  },
  {
    id: 10,
    name: "Green Street Pool & Splash Park",
    agency: "City Recreation",
    category: "Parks & Climate",
    phase: 1,
    cost: "Multi-source",
    location: "Green St pool facility",
    coords: [42.4755, -71.1445], // Green St pool (approximate)
    plain:
      "Upgrades at the Green Street pool: a new splash park and bathroom improvements, part of a wider recreation package that also touches Ferullo Field and Woburn Center's pocket park.",
    updates: [{ date: "2025", sort: 20250601, text: "Funded in 5-year capital improvement plan" }],
    links: [],
    newsQuery: "Woburn Green Street pool splash park",
    funding: "Capital improvement plan",
  },
];

// Hand-curated links first, then the generated ones.
export function projectLinks(p) {
  const links = [...(p.links || [])];
  if (p.massdotProject) {
    links.push({
      label: `MassDOT project #${p.massdotProject} — hearings & documents`,
      url: `https://www.mass.gov/search?q=${p.massdotProject}`,
    });
  }
  if (p.newsQuery) {
    links.push({
      label: "Recent news coverage",
      url: `https://news.google.com/search?q=${encodeURIComponent(p.newsQuery)}`,
    });
  }
  return links;
}
