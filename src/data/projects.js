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

// The date a person last confirmed this data is current (YYYY-MM-DD). Bump it in
// every weekly update PR, including "checked, no changes" weeks, since merging
// that PR is the confirmation. If it gets older than STALE_AFTER_DAYS, the site
// shows a banner warning that the information may be out of date.
export const LAST_REVIEWED = "2026-12-22";
export const STALE_AFTER_DAYS = 60;

// Each project has `coords: [lat, lng]` for its map marker, or `coords: null`
// for citywide programs (listed in a "Citywide" panel on the map instead).
// Add `areaRadius` (meters) when only the general area is known: the map shades
// a circle of that size around the pin instead of implying an exact spot.
// Most are approximate, placed from the street address or landmark named in
// public documents — refine them as better locations are confirmed.

export const PROJECTS = [
  {
    id: 1,
    name: "PFAS Water Treatment Plant Upgrade",
    agency: "City DPW",
    category: "Water & Sewer",
    phase: 2,
    location: "Water Treatment Plant",
    coords: [42.46403, -71.15383], // Horn Pond Water Treatment Plant — placed by hand on the map
    plain:
      "The city's biggest project: adding carbon filters to the Horn Pond water treatment plant to remove PFAS ('forever chemicals') from Woburn's drinking water. Under construction since March 2025. The new treatment was expected to be fully running by fall 2026, a few months later than the original July target. As of December 22, 2026, the city's project list still says construction is under way, and neither the city nor local news has announced that the new filters are in use. The city's November 2026 test came in at 16.1 parts per trillion, under the state limit of 20.",
    updates: [
      { date: "Nov 2026", sort: 20261115, text: "City's November PFAS test: 16.1 parts per trillion (state limit 20); the third-quarter 2026 average was 17.0" },
      { date: "2026", sort: 20260701, text: "Plant manager says the new treatment should be fully operational by fall 2026" },
      { date: "Jan 2026", sort: 20260113, text: "New PFAS filters under construction at the plant" },
      { date: "Sep 2025", sort: 20250904, text: "City notice: PFAS slightly above the state limit in July–August; upgrade targeted for July 2026" },
      { date: "Mar 2025", sort: 20250301, text: "Construction contract awarded; site work begins" },
      { date: "2024", sort: 20240601, text: "Federal ARPA funds appropriated for design" },
    ],
    links: [
      { label: "City: PFAS treatment plant site work begins (Mar 2025)", url: "https://woburnma.gov/news/2025/03/press-release-pfas-water-treatment-plant-site-work-begins/" },
      { label: "Daily Times Chronicle: plant expected to go live in the fall", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_69cd2d3d-9931-49b4-bf60-ed62f62df651.html" },
      { label: "City: PFAS test results (updated monthly)", url: "https://woburnma.gov/government/water-department/pfas/" },
      { label: "City: proposed and current construction projects (status)", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/" },
      { label: "City PFAS public notice (Sep 2025, PDF)", url: "https://woburnma.gov/wp-content/uploads/2025/09/Woburn-3347000-July-August-2025-PFAS6-Public-Education_Final_090425.pdf" },
    ],
    newsQuery: "Woburn water treatment plant PFAS",
    funding: "Water/sewer debt + ARPA funds",
  },
  {
    id: 2,
    name: "I-95 Northbound Lane Expansion",
    agency: "MassDOT",
    category: "Roads & Bridges",
    phase: 1,
    location: "I-95 NB from I-93 (Reading) to North Ave (Wakefield), ~1.7 miles",
    coords: [42.50268, -71.10728], // I-95 NB — placed by hand on the map
    plain:
      "A state project to ease the I-95 northbound bottleneck just past the I-93 cloverleaf: a fifth lane up to the Route 28 exit and a fourth lane on to North Ave, plus wider shoulders and new noise barriers. MassDOT presented the design in April 2026; no construction date has been announced.",
    updates: [
      { date: "Apr 9, 2026", sort: 20260409, text: "MassDOT holds virtual design public hearing" },
      { date: "May 2024", sort: 20240515, text: "First public information meeting" },
    ],
    massdotProject: "609527",
    links: [
      { label: "MassDOT design public hearing (Apr 2026)", url: "https://www.mass.gov/event/reading-stoneham-and-wakefield-improvements-on-i-95-northbound-04-09-2026" },
      { label: "Hearing handout: project scope (PDF)", url: "https://www.mass.gov/doc/massdot-hearing-handout-reading-stoneham-wakefield-4926/download" },
    ],
    newsQuery: "I-95 northbound lane Woburn Wakefield",
    funding: "State (MassDOT)",
  },
  {
    id: 3,
    name: "Cambridge Rd / Bedford Rd Intersection Rebuild",
    agency: "MassDOT",
    category: "Roads & Bridges",
    phase: 1,
    location: "Cambridge Rd (Rte 3) at Bedford Rd & S. Bedford St (Burlington line)",
    coords: [42.48004, -71.18543], // Cambridge Rd (Rte 3) / Bedford Rd / S. Bedford St — placed by hand on the map
    plain:
      "Rebuilding the busy Route 3 intersection on the Woburn–Burlington line with a new traffic signal, turn lanes, sidewalks, and bike lanes. The state legislature cleared the land rights in 2026, and MassDOT received the final (100%) design in September 2026. MassDOT's project page now lists construction beginning in autumn 2027, later than local news reports earlier in 2026 had suggested.",
    updates: [
      { date: "Sep 10, 2026", sort: 20260910, text: "MassDOT receives the final (100%) design; its project page lists construction beginning autumn 2027" },
      { date: "Fall 2026", sort: 20261001, text: "Local news: construction tentatively expected to begin before 2027" },
      { date: "Mar 2026", sort: 20260326, text: "State report cited by Patch: construction to start in early 2027 and take about two years" },
      { date: "2026", sort: 20260601, text: "Legislature passes bill letting MassDOT take needed easements (Ch. 173, Acts of 2026)" },
      { date: "Mar 2024", sort: 20240327, text: "MassDOT design public hearing" },
    ],
    massdotProject: "608067",
    links: [
      { label: "MassDOT project page (status and construction start)", url: "https://hwy.massdot.state.ma.us/ProjectInfo/Main.asp?ACTION=ViewProject&PROJECT_NO=608067" },
      { label: "Daily Times Chronicle: project could start before New Year", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_b8494cee-77db-4912-bc6c-f8595d4d4059.html" },
      { label: "Patch: construction to start early 2027 (Mar 2026)", url: "https://patch.com/massachusetts/woburn/dangerous-crossroads-headed-reroute-here-s-look" },
      { label: "Legislature passes easement bill", url: "https://richhaggerty.com/legislature-passes-bill-clearing-way-for-cambridge-road-intersection-reconstruction-in-woburn-and-burlington/" },
      { label: "MassDOT design public hearing (Mar 2024)", url: "https://www.mass.gov/event/woburn-and-burlington-intersection-reconstruction-at-route-3-bedford-road-and-south-bedford-street-03-27-2024" },
    ],
    newsQuery: "Woburn Bedford Road Cambridge Road intersection",
    funding: "State & federal (Boston MPO TIP)",
  },
  {
    id: 4,
    name: "New Boston Street Bridge",
    agency: "MassDOT",
    category: "Roads & Bridges",
    phase: 3,
    location: "New Boston St over the MBTA tracks, by Anderson RTC",
    coords: [42.52162, -71.14743], // New Boston St bridge over the MBTA — placed by hand on the map
    plain:
      "Done: New Boston Street crosses the railroad again for the first time since the 1970s, reconnecting North Woburn and Wilmington. The new bridge has two travel lanes, shoulders, and sidewalks. The city's FY27 budget also funds follow-up work around the site.",
    updates: [
      { date: "Oct 2026", sort: 20261015, text: "MassDOT ribbon cutting celebrates the completed bridge" },
      { date: "Sep 3, 2026", sort: 20260903, text: "New bridge opens to traffic" },
      { date: "Jun 2026", sort: 20260615, text: "FY27 capital budget approves funding for continued work" },
    ],
    links: [
      { label: "MassDOT: ribbon cutting for the new bridge", url: "https://www.mass.gov/news/massdot-hosts-ribbon-cutting-to-celebrate-opening-of-new-boston-street-bridge" },
      { label: "Advisory: bridge opens to travel", url: "https://www.wilmingtonma.gov/node/217066" },
    ],
    newsQuery: "Woburn New Boston Street bridge",
    funding: "State/federal (MassDOT) + city capital budget",
  },
  {
    id: 5,
    name: "Shaker Glen Environmental Park",
    agency: "City Engineering",
    category: "Parks & Climate",
    phase: 1,
    location: "Shaker Glen area",
    coords: [42.46617, -71.18088], // Shaker Glen — placed by hand on the map
    plain:
      "A flood-resilience and open-space project turning the Shaker Glen area into an environmental park — paths, wildlife habitat, flood storage, and restoring a brook diverted in the 1950s. Still in design and permitting (60% conceptual plan); the city lists it as a long-term project and hasn't announced a construction date. The new Hurld Park on Bedford Road, which used to be listed here, is now its own project.",
    updates: [
      { date: "2026", sort: 20260110, text: "In design and permitting; 60% conceptual plan" },
      { date: "Apr 2024", sort: 20240401, text: "Public meeting held; preliminary concepts shared" },
    ],
    links: [
      { label: "City project page", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/shaker-glen-environmental-park/" },
      { label: "City: proposed and current construction projects (lists it as long-term)", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/" },
    ],
    newsQuery: "Woburn Shaker Glen",
    funding: "State design and construction grants",
  },
  {
    id: 6,
    name: "Horn Pond Fish Ladder",
    agency: "City Engineering",
    category: "Parks & Climate",
    phase: 2,
    location: "Scalley Dam, Horn Pond",
    coords: [42.46538, -71.15181], // Scalley Dam at the Horn Pond outlet — placed by hand on the map
    plain:
      "A fish ladder at Horn Pond's Scalley Dam so river herring and eels can reach 100+ acres of spawning habitat — with viewpoints including an underwater viewing window. Ground broke in August 2026; the goal is to finish before the spring 2027 herring run.",
    updates: [
      { date: "Nov 5, 2026", sort: 20261105, text: "Construction under way: city drone photo shows contractors preparing for the first concrete pour" },
      { date: "Sep 2026", sort: 20260918, text: "Work begins expanding the Horn Pond parking lot on Lake Ave (about 30 more spaces) for expected visitors" },
      { date: "Aug 19, 2026", sort: 20260819, text: "Groundbreaking ceremony; construction begins" },
      { date: "Mar 2026", sort: 20260316, text: "Construction funding secured, including a large anonymous gift" },
      { date: "FY24", sort: 20240201, text: "Design phase funded" },
    ],
    links: [
      { label: "City: groundbreaking for new fish passage (Aug 2026)", url: "https://woburnma.gov/news/2026/08/city-of-woburn-and-mystic-river-watershed-association-host-groundbreaking-ceremony-for-new-fish-passage-at-horn-pond/" },
      { label: "City project page", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/horn-pond-fish-passage/" },
      { label: "Mystic River Watershed Assn: construction funding secured", url: "https://mysticriver.org/news/2026/3/16/press-release-construction-funding-secured-for-horn-pond-fish-passage" },
      { label: "City: adding 30 parking spaces at Horn Pond (Apr 2026)", url: "https://woburnma.gov/news/2026/04/city-of-woburn-to-add-30-parking-spaces-at-horn-pond/" },
      { label: "City DPW road work alerts (Horn Pond parking lot, Sep 2026)", url: "https://woburnma.gov/government/public-works/street-sweeping/" },
    ],
    newsQuery: "Woburn Horn Pond fish ladder",
    funding: "Industri-Plex settlement funds + federal NAWCA grant + private gift",
  },
  {
    id: 7,
    name: "North Woburn Trunk Sewer Rehab",
    agency: "City DPW",
    category: "Water & Sewer",
    phase: 2,
    location: "North Woburn (general area; exact streets not published)",
    coords: [42.5030, -71.1480], // center of the shaded area; North Woburn
    areaRadius: 900, // meters; no published route, so the map shades the general area
    plain:
      "Repairing and relining the aging 'North Woburn Trunk' sewer line to cut groundwater leaking into the system — which lowers what Woburn pays the MWRA every year. The 2023 plan was to reline the southern section in 2024 and study the northern section first. No newer public update from the city or the MWRA has turned up since.",
    updates: [
      { date: "2023", sort: 20230801, text: "MWRA approves sewer-repair aid: design and relining of the southern section planned for 2024, and a study of the northern section" },
      { date: "FY25", sort: 20250101, text: "Construction phase begins" },
      { date: "FY24", sort: 20240115, text: "Design work completed" },
    ],
    links: [
      { label: "MWRA sewer-repair aid report, Woburn project details (Aug 2024, PDF)", url: "https://www.mwra.com/media/file/infinf24.pdf" },
      { label: "City Capital Improvement Plan FY24–FY28 (PDF)", url: "https://woburnma.gov/wp-content/uploads/2024/02/Woburn-Capital-Improvement-Plan-Projects-FY24-FY28.pdf" },
    ],
    newsQuery: "North Woburn sewer",
    funding: "MWRA grants + interest-free loans",
  },
  {
    id: 8,
    name: "FY27 Street Paving & Sidewalks",
    agency: "City DPW",
    category: "Roads & Bridges",
    phase: 2,
    location: "Citywide",
    coords: null, // citywide
    plain:
      "This year's road repaving and sidewalk replacement program, paid for with state Chapter 90 road money plus city funds, including new ADA-compliant curb ramps. The city's road work alerts haven't posted a new paving notice since the fall round started on September 28, 2026.",
    updates: [
      { date: "Sep 28, 2026", sort: 20260928, text: "Milling and repaving scheduled to start on 13 streets, including parts of Bedford Rd, Lawrence St, Mishawum Rd, and North Maple St" },
      { date: "Aug 2026", sort: 20260819, text: "Repaving scheduled on Russell St, New Boston St (Merrimac to Presidential), and Pento Rd" },
      { date: "Jun 2026", sort: 20260616, text: "City Council approves FY27 capital budget" },
    ],
    links: [
      { label: "City DPW road work alerts (paving schedule)", url: "https://woburnma.gov/government/public-works/street-sweeping/" },
    ],
    newsQuery: "Woburn street paving sidewalks",
    funding: "Chapter 90 (state) + city free cash",
  },
  {
    id: 9,
    name: "Stormwater MS4 Compliance Work",
    agency: "City Engineering",
    category: "Water & Sewer",
    phase: 2,
    location: "Citywide",
    coords: null, // citywide
    plain:
      "Ongoing drainage and stormwater upgrades required under the federal MS4 permit — catch basins, outfalls, and water-quality work. The city said field work would resume in spring 2026 and hasn't posted an update on this year's work since.",
    updates: [{ date: "Spring 2026", sort: 20260401, text: "City says field work resumes after the winter pause" }],
    links: [
      { label: "City: stormwater management", url: "https://woburnma.gov/government/engineering/stormwater/" },
      { label: "City: proposed and current construction projects (status)", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/" },
    ],
    newsQuery: "Woburn stormwater drainage",
    funding: "City operating + capital funds",
  },
  {
    id: 10,
    name: "Green Street Splash Pad",
    agency: "City Recreation",
    category: "Parks & Climate",
    phase: 3,
    location: "60 Green St",
    coords: [42.47664, -71.14066], // 60 Green St — placed by hand on the map
    plain:
      "Done: the old Green Street pool was replaced with a splash pad and new ADA-accessible restrooms. Part of the former pool site is now a skateboard park.",
    updates: [
      { date: "Jun 2025", sort: 20250601, text: "Splash pad opens" },
      { date: "2024", sort: 20240601, text: "Construction contract awarded" },
    ],
    links: [
      { label: "City: Green Street Spray Park", url: "https://woburnma.gov/government/recreation/green-street-spray-park/" },
    ],
    newsQuery: "Woburn Green Street pool splash park",
    funding: "State grant + city appropriations",
  },
  {
    id: 11,
    name: "Anderson RTC Pedestrian Bridge",
    agency: "City Engineering",
    category: "Roads & Bridges",
    phase: 1,
    location: "Between the Anderson RTC train station and New Boston St",
    coords: [42.5185, -71.14587], // placed by hand on the map
    plain:
      "A planned walking bridge linking the Anderson RTC commuter rail station to the New Boston Street area, so people can walk to the train without a long detour. The city is doing early (preliminary) design now so it's ready to build when construction money is found. The mayor expects it to be built as part of a future redevelopment of the Anderson RTC site; a developer's plan backed by Massport in November 2026 shows a footbridge, but it's unclear who would pay for it.",
    updates: [
      { date: "Nov 19, 2026", sort: 20261119, text: "Massport's board backs a developer's plan for the Anderson RTC site; its slides show a pedestrian bridge to New Boston St, but it's unclear who would pay for it" },
      { date: "Nov 2026", sort: 20261103, text: "Mayor says the footbridge is still a city goal and expects it to be built as part of a future Anderson RTC redevelopment" },
      { date: "Feb 9, 2026", sort: 20260209, text: "City seeks consultants to design the footbridge; money to build it hasn't been identified yet" },
      { date: "Sep 30, 2025", sort: 20250930, text: "State awards the city a MassWorks grant for the project" },
      { date: "Jan 30, 2025", sort: 20250130, text: "City applies for a federal BUILD planning grant to design the bridge" },
    ],
    links: [
      { label: "City project page", url: "https://woburnma.gov/government/engineering/proposed-municipal-projects/pedestrian-bridge/" },
      { label: "State MassWorks grant award letter (PDF)", url: "https://woburnma.gov/wp-content/uploads/2026/02/Woburn_00322.pdf" },
      { label: "Daily Times Chronicle: Massport backs Anderson RTC redevelopment plan (Nov 2026)", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_bac3f54d-0122-481e-ad33-8bd86029a32b.html" },
      { label: "Daily Times Chronicle: mayor on future Anderson RTC connections (Nov 2026)", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_f0eb3b5c-6e82-4fdf-adcc-7d6e14ee8454.html" },
      { label: "Patch: city seeks designers for the footbridge (Feb 2026)", url: "https://patch.com/massachusetts/woburn/so-near-so-far-woburn-looks-bridge-gap-transit-center" },
      { label: "City BUILD planning grant application (PDF)", url: "https://woburnma.gov/wp-content/uploads/2026/02/Project-Description.pdf" },
    ],
    newsQuery: "Woburn Anderson RTC pedestrian bridge",
    funding: "State MassWorks grant",
  },
  {
    id: 12,
    name: "Woburn Common Traffic Redesign",
    agency: "City + MassDOT",
    category: "Roads & Bridges",
    phase: 0,
    location: "Woburn Common: Main St (Rte 38), Pleasant St, Montvale Ave, Winn St",
    coords: [42.4800, -71.1520], // approximate; fix with ?edit
    plain:
      "A planned rework of the streets and traffic circle around Woburn Common to improve traffic flow, pedestrian safety, and access to the Common. Construction is targeted for fiscal year 2029, and the city's new downtown zoning plan is being lined up with it.",
    updates: [
      { date: "Apr 8, 2026", sort: 20260408, text: "Public meeting on the downtown plan, which is being coordinated with the FY2029 traffic project" },
    ],
    links: [
      { label: "City: Downtown Woburn Revitalization (FY2029 traffic project)", url: "https://woburnma.gov/government/planning-and-economic-development/downtown-woburn-revitalization-and-zoning-updat/" },
    ],
    newsQuery: "Woburn Common traffic rotary redesign",
    funding: "Not yet confirmed",
  },
  {
    id: 13,
    name: "Presidential Way / New Boston St Intersection",
    agency: "City of Woburn",
    category: "Roads & Bridges",
    phase: 1,
    location: "Presidential Way at New Boston St / Woburn St (near the Wilmington line)",
    coords: [42.52456, -71.14811], // Presidential Way at New Boston St — placed by hand by the owner
    plain:
      "Rebuilding the intersection where Presidential Way meets New Boston Street in North Woburn: road improvements, new sidewalks and wheelchair-accessible curb ramps, and groundwork for a future traffic signal. The city re-advertised the construction contract with bids due November 19, 2026. As of December 22, the city's bid page still lists it as open and hasn't named a contractor, and no start date has been announced.",
    updates: [
      { date: "Nov 3, 2026", sort: 20261103, text: "City re-advertises the construction contract; bids due Nov 19" },
      { date: "Aug 12, 2026", sort: 20260812, text: "City advertises the construction contract for bids" },
    ],
    links: [
      { label: "City bid posting (Aug 2026): scope of work", url: "https://woburnma.gov/bid-postings/ifb-27-04-presidential-way-new-boston-street/" },
      { label: "City bid posting: re-bid (Nov 2026)", url: "https://woburnma.gov/bid-postings/ifb-27-04-re-bid-of-presidential-way/" },
    ],
    newsQuery: "Woburn Presidential Way New Boston Street intersection",
    funding: "Not yet confirmed",
  },
  {
    id: 14,
    name: "Library Park Inclusive Playground",
    agency: "City Recreation",
    category: "Parks & Climate",
    phase: 1,
    location: "Library Park, beside the police station",
    coords: [42.48041, -71.15637], // Library Park — placed by hand (owner's Google Maps pin)
    plain:
      "Replacing the older playground at Library Park with a new all-inclusive one: play equipment for kids of all abilities, including children with disabilities, and fully accessible walkways. The design is done and a state grant covers part of the cost, but the city still has to find the rest of the money, so no construction date is set.",
    updates: [
      { date: "Dec 1, 2026", sort: 20261201, text: "City Council accepts a state PARC grant for the playground; money for the rest of the project hasn't been identified yet" },
      { date: "Oct 2026", sort: 20261001, text: "City learns it won a state PARC park grant for the project" },
      { date: "Jan–May 2026", sort: 20260122, text: "Recreation Dept. holds three public meetings (Jan 22 to May) to gather input on the design" },
    ],
    links: [
      { label: "Daily Times Chronicle: Council accepts grant for new Library Park playground (Dec 2026)", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_8fbe3527-aa43-444e-a02a-6889c3d2eb1c.html" },
      { label: "Recreation Dept.: community meeting 3 design boards (May 2026, PDF)", url: "https://woburnma.myrec.com/forms/6820_library_park__community_meeting_3_boards__for_web__20260513.pdf" },
    ],
    newsQuery: "Woburn Library Park playground",
    funding: "State PARC grant (rest not yet identified)",
  },
  {
    id: 15,
    name: "Hurld Park",
    agency: "City Recreation",
    category: "Parks & Climate",
    phase: 2,
    location: "75 Bedford Rd (old Hurld School site)",
    coords: [42.485, -71.1681], // same pin as the Hurld Park entry in parks.js
    plain:
      "A new park being built in stages on the old Hurld School site: a playground, splash pad, walking trails, open lawn, and later a restored stream and wetland. The playground and walking path opened on November 20, 2026, while the rest of the first phase is still being built. The city plans a grand opening in spring 2027 once the first phase is finished.",
    updates: [
      { date: "Nov 20, 2026", sort: 20261120, text: "Playground and walking path open to the public (weekdays 3 PM to dusk, weekends dawn to dusk). Other parts are still under construction, and the park will close for a few days for final parking lot paving. The recreation director says a grand opening is planned for spring 2027; a later phase will restore wetlands at the back of the site" },
      { date: "Nov 2026", sort: 20261101, text: "Recreation dept. says a soft opening of the playground is possible in 2–3 weeks if it can be done safely; the rest of the park is still under construction" },
      { date: "Jul 2026", sort: 20260713, text: "Bedford Road closed for a week (Jul 13–17) to finish drainage work for the park" },
      { date: "Jan 13, 2026", sort: 20260113, text: "Public update meeting: open lawn and trail work planned from fall 2026 to June 2027, with the first phase finished by June 2027" },
      { date: "Jan 5, 2026", sort: 20260105, text: "Construction begins on the first phase (playground and active-recreation park)" },
    ],
    links: [
      { label: "City: Hurld Park (playground opening and hours)", url: "https://woburnma.gov/government/recreation/hurld-park-vision/" },
      { label: "Daily Times Chronicle: city opens new Hurld Park playground (Nov 2026)", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_905f1b8e-028e-41f6-9aeb-b8739adbc4b1.html" },
      { label: "Daily Times Chronicle: city mulls soft opening of Hurld Park playground", url: "https://homenewshere.com/daily_times_chronicle/news/woburn/article_d48a4262-72fb-4ffa-b29a-1fc695bae700.html" },
      { label: "Public update meeting slides (Jan 13, 2026, PDF)", url: "https://woburnma.gov/wp-content/uploads/2021/04/260113_WoburnHurldPark_PublicMtg5_Final.pdf" },
      { label: "City DPW road work alerts (Hurld Park drainage closure, Jul 2026)", url: "https://woburnma.gov/government/public-works/street-sweeping/" },
    ],
    newsQuery: "Woburn Hurld Park",
    funding: "State MEMA grants for design and the wetland phase (other sources not confirmed)",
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
