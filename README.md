# Woburn Works

Every public works project in Woburn, MA — all in one place. Live at [woburnworks.com](https://woburnworks.com).

Part of the **whatstheybuilding** project: making local government construction and capital projects legible to the residents who pay for them.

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

## Infrastructure as code (CloudFormation)

The site is fully static — no backend, no API keys, no environment variables.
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
records there instead. The address is defined once as `CONTACT_EMAIL` in
`src/components/shared.jsx`.

## Scope

Deliberately minimal: a searchable list and map of projects with current
status, update history, and links to source info/articles. No email alerts,
accounts, feedback forms, or tracking.

Possible later additions:

- **Analytics**: visits are counted with GoatCounter (dashboard: https://douglasmello.goatcounter.com). No cookies or personal data. Opening a project counts an anonymous `project-<id>` event so you can see which projects get the most interest. To keep your own visits out of the numbers, open `https://woburnworks.com/#toggle-goatcounter` once in each browser you use.
- **Exact locations**: most project `coords` are approximate (placed from addresses/landmarks in public documents) — refine them as you confirm sites.

## Structure

```
src/
  data/projects.js      ← the "database" — edit this weekly
  components/
    shared.jsx           ← Badge, PhaseRoad, SectionLabel
    ProjectCard.jsx
    MapView.jsx          ← Mapbox GL map
    MapExplorer.jsx      ← map + project sidebar layout
    panels.jsx           ← UpdatesFeed, AboutTab
  App.jsx                ← tabs, filters, state
```
