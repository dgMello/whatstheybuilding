# Woburn Works

Every public works project in Woburn, MA — all in one place. Live at [woburnworks.com](https://woburnworks.com).
Want one for your town? See [Start your own city](#start-your-own-city).

Part of the **whatstheybuilding** project: making local government construction and capital projects legible to the residents who pay for them.

## Start your own city

The code isn't tied to Woburn. Everything town-specific is in
`src/city.config.js` (names, map center, boundary, data sources, which tabs are
on, tokens), plus the data files in `src/data/`. To make a site for your town:

1. **Fork** this repo on GitHub and clone your fork.
2. **Set it up** (needs Node 20+ and internet):

   ```bash
   npm install
   npm run setup -- "Burlington, MA"
   ```

   It finds the town in OpenStreetMap, asks a few questions (site name, domain,
   contact email, Mapbox token, analytics), then rewrites `src/city.config.js`
   and replaces Woburn's data with your town's:

   | What | Where it comes from |
   | --- | --- |
   | Map center, zoom, search area | Town boundary and town hall in OpenStreetMap |
   | Streets for the snow tracker | OpenStreetMap (`npm run streets`) |
   | Parks, playgrounds, fields, conservation land | OpenStreetMap, with outlines (`npm run parks`) |
   | Schools for the walk check | OpenStreetMap |
   | Sidewalks | MassDOT Road Inventory, **Massachusetts only** (`npm run sidewalks`) |
   | Projects | Starts empty: that part is yours |

   Outside Massachusetts the Sidewalks tab turns off, since the data is from
   MassDOT. Flags skip the questions: `--yes`, `--domain`, `--email`,
   `--site-name`, `--government "City of Burlington"`, `--mapbox pk.…`,
   `--goatcounter code`, `--projects-url …`, `--no-snow`.
3. **Check the generated data.** `src/data/parks.js` and `schools.js` come
   straight from OpenStreetMap: add neighborhoods, addresses, trails and a
   short description for each park, and drop anything that isn't public.
4. **Add projects** to `src/data/projects.js` from your town's capital plan,
   project pages and meeting minutes (format under "Updating project data").
5. **Mapbox:** create a free account, make a public token restricted to your
   domain and `localhost`, and set `mapboxToken`. Maps stay blank without it.
6. **Deploy** like Woburn's (below): `infra/template.yaml` with your fork's URL,
   `DomainName` and `SiteSlug`; or any static host, since `npm run build`
   gives a plain `dist/` folder.
7. **Snow tracker (optional):** deploy `infra/plow-api.yaml` under your own
   stack name with `SiteSlug`, `StormPoint` (your town center, `lat,lng`),
   `NwsUserAgent` and `AllowedOrigins`, then set `plowApiUrl`. Until then the
   Snow tab shows the street map and says reporting isn't live yet. Turn the
   tab off with `features.snow: false`.
8. **Security headers:** in `customHttp.yml`, swap in your plow API URL and
   GoatCounter host (or remove them). Amplify applies the file on deploy.

Tabs can be turned off one by one in `features` in `src/city.config.js`. The
page title and social preview text in `index.html` are filled in from the
config at build time. The browser icon and social share picture are files in
`public/` (`favicon.svg`, `apple-touch-icon.png`, `og-image.png`, 1200x630);
the share picture shows Woburn's name, so replace it with your town's.

Please keep the "independent site, not run by the City/Town" wording, and
let us know at info@woburnworks.com when your town's site is up.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Deploy to AWS Amplify Hosting (first time)

1. Push this repo to GitHub.
2. AWS Console → **Amplify** → **Create new app** → **GitHub** → authorize and select
   `dgMello/whatstheybuilding`, branch `main`.
3. Amplify detects Vite and reads `amplify.yml` (already in this repo — build
   output goes to `dist/`). Click **Save and deploy**.
4. Once the first build is green, go to **Hosting → Custom domains** → **Add domain**
   → `woburnworks.com`. Amplify provisions the SSL cert automatically.
   - If the domain is in Route 53 in the same account, DNS is wired automatically.
   - If it's registered elsewhere, add the CNAME/ANAME records Amplify shows you
     at your registrar (or transfer DNS to Route 53 for the smoothest setup).
5. Recommended: **App settings → Branch settings** — keep auto-build on `main` only.

Every `git push` to `main` after this auto-deploys. At MVP traffic this stays
within Amplify's free usage (15 GB served / 1,000 build minutes per month);
worst case it's ~$1–2/month.

## Updating project data (the weekly job)

All project data lives in `src/data/projects.js`. To add a project or post an update, edit that file and push. Sources to check weekly:

- City of Woburn engineering department — proposed & current construction projects page
- City Council agendas and minutes (capital appropriations, project votes)
- Capital Improvement Plan PDFs (annual)
- MassDOT project database (state projects in Woburn)
- Woburn Patch / Daily Times Chronicle for status news

Each project has `coords: [lat, lng]` for its map pin. Easiest way to fix a pin: open the site with `?edit` at the end of the URL (e.g. `https://woburnworks.com/?edit`, or just run `npm run dev`), zoom in, drag the pin to the right spot, hit **Copy**, and paste the `coords` line into that project (or right-click a spot in Google Maps to copy its coordinates), or `coords: null` for citywide programs, which are listed in the map's "Citywide" panel. If only the general area is known (no published address or route), keep a center `coords` and add `areaRadius: <meters>`; the map shades that area instead of implying an exact spot.

After every update, including weeks with no news, set `LAST_REVIEWED` in `projects.js` to the date you checked. The site shows it as "Project data last reviewed …", and if it gets older than `STALE_AFTER_DAYS` (60) a banner warns visitors the information may be out of date and points them to the City's projects page. That way, if updates stop, the site says so itself instead of silently going stale.

Update format: add an entry to the project's `updates` array with a human-readable `date`, a numeric `sort` key (YYYYMMDD), and plain-English `text`. Adjust `phase` (0=Planning, 1=Design, 2=Construction, 3=Complete) when status changes. Add source links to the project's `links` array as `{ label, url }` (city pages, council minutes, MassDOT listings, news articles) — they show under "Learn more" on the project card. Two links are generated automatically and need no upkeep: set `newsQuery` (search terms) for a live "Recent news coverage" Google News link, and `massdotProject` (MassDOT project file number) on state projects for a mass.gov search of that project's hearings and documents.

## Parks (Parks tab)

A map and list of every city park, playground, field and conservation area, with filter chips by amenity. The data lives in `src/data/parks.js` (locations from OpenStreetMap, details from Woburn Recreation). To change a park, edit its entry: `coords: [lat, lng]` places the dot, an optional `bbox: [south, north, west, east]` shades an approximate outline, and `amenities` drives the filters.

Park outlines are the real shapes from OpenStreetMap. Each park in `src/data/parks.js` names its shape with `osm: "way/123"` (or `"relation/456"`, or an array for a park drawn in pieces), and `npm run parks` downloads them into `src/data/park-outlines.json`. Commit that file. Re-run it after adding a park or an `osm` id, or after someone fixes a shape on openstreetmap.org. It warns if a shape lands more than 300 m from the park's pin, which usually means a wrong id. To find a park's id, click the park on openstreetmap.org with the "Query features" tool (the ? button). The `bbox`/`angle` box described below is only a fallback for parks OpenStreetMap doesn't have.

To fix a park's dot, use the same pin edit mode as projects (`npm run dev`, or `?edit` on the site): open the Parks tab, drag the dot, and copy the lines from the panel into `parks.js`. For a park with no OSM shape, fix its box (`bbox`) by selecting the park in edit mode, drag the four corner handles to resize it and the orange ↻ handle to rotate it; a park with no outline gets an "Add outline" button. The panel gives `bbox:` and `angle:` lines for each changed outline, next to any `coords:` line. `bbox` is the rectangle before rotating, and `angle` turns it clockwise around its center (leave `angle` out for 0). Moving a dot doesn't move its outline. Park edits are kept separately from project moves. Don't write "what's changing" text into a park. Instead, list the related project ids from `projects.js` in its `projects` array. The park card then shows those projects' current phase and links to them, so the weekly project update keeps parks current too.

## Sidewalks (Sidewalks tab)

A map of which Woburn streets have a sidewalk on both sides, one side, or none,
from MassDOT's Road Inventory (public domain, credited in the tab). To refresh
it:
```bash
npm run sidewalks
```
This writes `src/data/sidewalk-streets.json` and `src/data/sidewalk-totals.json`.
Commit both. MassDOT's records can be out of date, so spot-check streets you
know against Street View, and fix what residents report through the tab's
"Tell us" link. Totals cover public streets only; private (unaccepted) ways are
drawn dashed and not counted.

Some "streets" in MassDOT's data are really walking trails (Woburn Parkway
along Horn Pond, for example), so they shouldn't count as missing a sidewalk.
List them in `src/data/sidewalk-overrides.json` under `trails`, as the street
name shown on the map with a one-line note, then run `npm run sidewalks`.
They're drawn as "Walking trail", show the note, and are left out of the
sidewalk totals and the gaps list.

The tab's **Check a walk** mode finds a walking route between any two places
(an address, a school, the user's location, or a tap on the map) with Mapbox's
Directions API, then shows how much of it runs along streets with sidewalks on
both sides, one side, or none, using the same MassDOT data. Schools are listed in
`src/data/schools.js`. The start and end points go to Mapbox, never to us; the
About tab's privacy note says so.

## Snow plow tracker (❄ Snow tab)

Residents report whether their street has been plowed. Reports are anonymous and
clear after 24 hours. It's the site's only backend, kept in its own stack so the
static site never depends on it.

One-time setup:

1. Generate the street list (needs normal internet access):
   ```bash
   npm run streets
   ```
   This writes `src/data/streets.json` from OpenStreetMap. Commit it.
   Long streets (over ~600 m) are split at cross streets into blocks like
   "Russell St: Cerqua St to Quail Run", since one person can only see part of
   a long street. Reports are per block. Re-run only if streets change: a
   re-run can shift block boundaries.
2. Deploy the API:
   ```bash
   aws cloudformation deploy \
     --template-file infra/plow-api.yaml \
     --stack-name woburn-works-plow \
     --capabilities CAPABILITY_IAM
   aws cloudformation describe-stacks --stack-name woburn-works-plow \
     --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text
   ```
3. Paste that URL into `plowApiUrl` in `src/city.config.js` and push.

Until step 3, the tab shows the street map and says reporting isn't live yet.
The API accepts calls from woburnworks.com, the Amplify preview URL and
localhost (the stack's `AllowedOrigins` parameter). Cost at Woburn scale is effectively $0 (Lambda + on-demand DynamoDB).

**Storms only.** Reporting is open only during winter storms. Every 10 minutes a
small function checks National Weather Service alerts for Woburn. A Winter Storm
Warning or Watch, Blizzard Warning, Winter Weather Advisory, Snow Squall Warning
or Ice Storm Warning that has started (or starts within 6 hours) opens reporting
until about 24 hours after the alert ends. Between storms the tab shows a
"bookmark this for the next storm" card, and the API refuses reports.
`woburnworks.com/#snow` opens the Snow tab directly. While a storm is on, every
page shows a bright yellow banner linking to the Snow tab, the Snow tab button
turns yellow, and the Snow card moves to the top of the Home page.

To force it open or closed, for example for a storm without an alert:
```bash
aws cloudformation deploy --template-file infra/plow-api.yaml \
  --stack-name woburn-works-plow --capabilities CAPABILITY_IAM \
  --parameter-overrides StormMode=on    # or off; StormMode=auto to go back
```

On a long street, the street as a whole is shown as "2 of 5 blocks plowed",
never rounded up to "plowed". Blocks with no reports count as unknown.

## Infrastructure as code (CloudFormation)

The site is static — no API keys, no environment variables. (The snow plow API is a separate stack; see above.)
`infra/template.yaml` defines the Amplify app, `main` branch, Route 53 hosted
zone, and woburnworks.com domain association.

```bash
aws cloudformation deploy \
  --template-file infra/template.yaml \
  --stack-name woburn-works \
  --parameter-overrides GitHubAccessToken=<github PAT with repo scope>
```

## Map (Mapbox)

The map uses Mapbox GL JS with a public access token committed in
`src/components/MapView.jsx`. Public tokens are meant to ship in the browser;
keep it locked down in Mapbox → Account → Tokens → URL restrictions:
`https://woburnworks.com`, `https://www.woburnworks.com`, your
`*.amplifyapp.com` preview URL, and `http://localhost:5173` for local dev.
The free tier covers 50,000 map loads/month.

## Contact email

`info@woburnworks.com` is forwarded to the owner's inbox by [ImprovMX](https://improvmx.com)
(the destination address is set in the ImprovMX dashboard). The DNS records it needs, MX, SPF,
and a monitor-only DMARC record, are in `infra/template.yaml`. They apply when the domain's
nameservers point at the Route 53 zone; if DNS is still hosted at GoDaddy, add the same
records there instead. The address is set once as `contactEmail` in `src/city.config.js` (exported as `CONTACT_EMAIL` from
`src/components/shared.jsx`.

## Scope

Deliberately minimal: a searchable list and map of projects with current
status, update history, and links to source info/articles, a parks map, plus
anonymous snow plow reports. No email alerts, accounts, feedback forms, or tracking.

Possible later additions:

- **Analytics**: visits are counted with GoatCounter (dashboard: https://douglasmello.goatcounter.com). No cookies or personal data. Opening a project counts an anonymous `project-<id>` event so you can see which projects get the most interest; opening a park counts `park-<id>`. To keep your own visits out of the numbers, open `https://woburnworks.com/#toggle-goatcounter` once in each browser you use.
- **Exact locations**: most project `coords` are approximate (placed from addresses/landmarks in public documents) — refine them as you confirm sites.

## Watershed (Watershed tab)

Which river each part of town drains to, with an address lookup. To build or
refresh the data (needs internet):

```bash
npm run watershed
```

Drainage areas are from the USGS Watershed Boundary Dataset (public domain, whole
US); the town line, streams and ponds are from OpenStreetMap. The tab stays hidden
until this has been run once. Descriptions are hand-written in
`src/data/watershed-notes.json`.

## Structure

```
src/
  data/projects.js      ← the "database" — edit this weekly
  data/parks.js         ← parks, playgrounds, conservation land
  data/park-outlines.json ← generated by `npm run parks`
  data/sidewalk-streets.json, sidewalk-totals.json ← generated by `npm run sidewalks`
  data/sidewalks.js     ← sidewalk labels and colors
  data/watershed.json, watershed-totals.json ← generated by `npm run watershed`
  data/watershed-notes.json ← hand-written notes on rivers, brooks and ponds
  data/schools.js       ← Woburn's schools (walk check, map markers)
  data/walkcheck.js     ← walking routes, address search, route-vs-sidewalk matching
  data/plow.js          ← plow API URL + statuses
  data/streets.json ← generated by `npm run streets`
  components/
    shared.jsx           ← Badge, PhaseRoad, SectionLabel
    ProjectCard.jsx
    MapView.jsx          ← Mapbox GL map
    MapExplorer.jsx      ← map + project sidebar layout
    HomeTab.jsx          ← Home: section cards + latest updates
    useStorm.js          ← is a storm on? (header banner, Home)
    panels.jsx           ← UpdatesFeed (Projects › Updates, Home), AboutTab
    ParksTab.jsx         ← Parks tab: filters, park list, park card
    SidewalksTab.jsx     ← Sidewalks tab: totals, filters, street card, biggest gaps
    SidewalksMap.jsx     ← streets colored by sidewalk coverage, schools, walk route
    WalkCheck.jsx        ← Sidewalks › Check a walk panel
    ParksMap.jsx         ← parks as dots + shaded outlines
    pinEdit.jsx          ← pin edit mode shared by the maps
    PlowTracker.jsx      ← ❄ Snow tab: search, report buttons, latest reports
    PlowMap.jsx          ← streets colored by plow status
    mapbox.js            ← shared Mapbox GL setup + style
    mapboxToken.js       ← the public Mapbox token
  App.jsx                ← tabs, filters, state
```

## License

The code is [MIT](LICENSE): use it, change it and run it for your own town. Data
keeps its source's terms: OpenStreetMap data (streets, parks, schools, outlines)
is © OpenStreetMap contributors under the ODbL, so keep the credit lines the
site already shows; MassDOT Road Inventory data is public domain.
