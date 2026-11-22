# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Woburn Works — a single-page React app that lists every public works project in Woburn, MA in one place, in plain language (roads, water/sewer, parks/climate). Part of the broader **whatstheybuilding** project (making local government construction/capital projects legible to residents). Deployed at woburnworks.com via AWS Amplify Hosting (defined in `infra/template.yaml`), auto-deploying on every push to `main`. The site is fully static — no backend, no env vars (the committed Mapbox token is a URL-restricted public token).

## Commands

```bash
npm install     # install deps
npm run dev     # start Vite dev server (http://localhost:5173)
npm run build   # production build (vite build)
npm run preview # preview the production build locally
```

There is no test suite, linter, or type checker configured in this repo — don't invent commands for them.

## Architecture

This is a small, static-data-driven app with no backend, no routing library, and no state management library — everything lives in a handful of files:

- `src/data/projects.js` is the "database": exports `PROJECTS` (the array of project records), `CATEGORIES`, `PHASES` (`Planning`/`Design`/`Construction`/`Complete`, index 0-3), `PHASE_COLORS`, and `WOBURN_CENTER`/`WOBURN_ZOOM` (map defaults). Each project has `coords: [lat, lng]` or `coords: null` for citywide programs; add optional `areaRadius` (meters) when only the general area is known, and the map shades a circle around the pin (GeoJSON layers added on `style.load` in `MapView.jsx`). `LAST_REVIEWED` (YYYY-MM-DD) is the date a person last confirmed the data; bump it in every update (including no-change weeks). `App.jsx` shows it in the header and, once it is older than `STALE_AFTER_DAYS`, a banner pointing to the City's projects page; this is computed at render time, so it needs no rebuild. This file is meant to be hand-edited weekly to add projects or push status updates — see the "Updating project data" section in README.md for the exact update format (`updates` array entries need `date`, a numeric `sort` key as `YYYYMMDD`, and plain-English `text`; `phase` is adjusted as status changes; `links` is an array of hand-curated `{ label, url }` source links; optional `newsQuery` and `massdotProject` fields generate extra links via `projectLinks()` in the same file).
- `src/App.jsx` owns all top-level state (tab, category filter, search query, list/map view, selected project) and renders the whole page inline — there's no router; "tabs" (`Projects` / `Updates` / `About`) are just conditional renders driven by `useState`. Styling throughout the codebase is inline `style={{...}}` objects, not CSS files or a CSS-in-JS library.
- `src/components/shared.jsx` holds small reusable pieces used across components: `condensed` (the Barlow Condensed font style object), `Badge`, `SectionLabel`, `PhaseRoad` (the phase-progress bar).
- `src/components/ProjectCard.jsx` renders a single project (badges, plain-English summary, phase road, expandable updates + funding + "Learn more" links).
- `src/components/MapView.jsx` wraps a Mapbox GL JS map (imperatively, via refs/`useEffect` — no react-mapbox wrapper) using the Mapbox Standard style with the "faded" basemap theme. The Mapbox **public** token (`pk.…`) is committed in this file on purpose — it's URL-restricted in the Mapbox account, so the site still needs no env vars. Markers are phase-colored diamond DOM elements (`mapboxgl.Marker`, pulsing when under construction); clicking one selects the project and flies to it with a 3D tilt; deselecting re-frames all pins flat. Projects with `coords: null` appear in a "Citywide" overlay panel instead. Pin CSS lives in a `<style>` tag in this file since markers are created outside React — don't give `.ww-icon` a `position`, it would override Mapbox's absolute marker positioning. Note project `coords` are `[lat, lng]` but Mapbox wants `[lng, lat]` (see `lngLat()`). A **full-screen** button (under the zoom control) makes the map wrapper `position: fixed` over the page and also calls the Fullscreen API where supported; Esc exits. In full screen the sidebar is hidden, so the selected project's `ProjectCard` floats over the map and `flyTo` offsets the pin clear of it. **Pin edit mode** (`EDIT_MODE`: on under `npm run dev`, or on any deploy via `?edit` in the URL) makes markers draggable and replaces the legend with a panel listing moved pins as `coords: [lat, lng],` lines to copy into `projects.js`; moves persist only in that browser's localStorage, never to the site.
- `src/components/MapExplorer.jsx` is the default Projects view: the map plus a sidebar (desktop ≥900px, side by side) or stacked below the map (mobile). The sidebar lists projects, or shows the selected project's `ProjectCard` expanded. `MapView` is loaded with `React.lazy` so Mapbox GL (over 90% of the JS) stays out of the initial bundle; `MapErrorBoundary` keeps the project list usable if the map fails to load.
- `src/components/panels.jsx` exports `UpdatesFeed` (all project updates across all projects, newest first, sorted by `sort` key) and `AboutTab` (static copy).

### Data flow

`App.jsx` filters `PROJECTS` in place (by category + search query over name/location/plain-English text) and passes the filtered list (memoized, so the map only re-frames when filters change) down to `MapExplorer` (map view, the default) or `ProjectCard` (list view). The map view widens the page container to 1180px; other views stay 640px. There is no global store; state changes flow one-directional from `App.jsx` down via props.

## Scope

Intentionally minimal: list + map of projects with status, updates, and source links. Email alerts / "Watch", the feedback form, and the email Lambda were deliberately removed to keep deployment static — don't re-add them unless asked. Analytics: GoatCounter only (script in `index.html`, no cookies); `track()` in `shared.jsx` counts anonymous `project-<id>` events when a project is opened on the map or expanded in the list. Keep it cookie-free; the About tab's Privacy note describes it. Contact: `CONTACT_EMAIL` in `shared.jsx` (info@woburnworks.com, forwarded by ImprovMX; MX/SPF/DMARC records in `infra/template.yaml`) appears in the About tab's Contact section, the footer, and a per-project "Report a correction" `mailto:` link with the project name in the subject. These are plain `mailto:` links, not a form. Dollar amounts (project costs, budget figures) are intentionally left out of the data and UI until they can be verified — don't add them back unless asked; `funding` names sources only.
