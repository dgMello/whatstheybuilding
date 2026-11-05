# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Woburn Works — a single-page React app that lists every public works project in Woburn, MA in one place, in plain language (roads, water/sewer, parks/climate). Part of the broader **whatstheybuilding** project (making local government construction/capital projects legible to residents). Deployed at woburnworks.com via AWS Amplify Hosting (defined in `infra/template.yaml`), auto-deploying on every push to `main`. The site is fully static — no backend, no env vars.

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

- `src/data/projects.js` is the "database": exports `PROJECTS` (the array of project records), `CATEGORIES`, `PHASES` (`Planning`/`Design`/`Construction`/`Complete`, index 0-3), `PHASE_COLORS`, and `WOBURN_CENTER`/`WOBURN_ZOOM` (map defaults). Each project has `coords: [lat, lng]` (mostly approximate) or `coords: null` for citywide programs. This file is meant to be hand-edited weekly to add projects or push status updates — see the "Updating project data" section in README.md for the exact update format (`updates` array entries need `date`, a numeric `sort` key as `YYYYMMDD`, and plain-English `text`; `phase` is adjusted as status changes; `links` is an array of hand-curated `{ label, url }` source links; optional `newsQuery` and `massdotProject` fields generate extra links via `projectLinks()` in the same file).
- `src/App.jsx` owns all top-level state (tab, category filter, search query, list/map view, selected project) and renders the whole page inline — there's no router; "tabs" (`Projects` / `Updates` / `About`) are just conditional renders driven by `useState`. Styling throughout the codebase is inline `style={{...}}` objects, not CSS files or a CSS-in-JS library.
- `src/components/shared.jsx` holds small reusable pieces used across components: `condensed` (the Barlow Condensed font style object), `Badge`, `SectionLabel`, `PhaseRoad` (the phase-progress bar).
- `src/components/ProjectCard.jsx` renders a single project (badges, plain-English summary, phase road, expandable updates + funding + "Learn more" links).
- `src/components/MapView.jsx` wraps a Leaflet map (imperatively, via refs/`useEffect` — no react-leaflet) on free CARTO Voyager tiles (OpenStreetMap data, no API key). Markers are phase-colored diamond `divIcon`s (pulsing when under construction); clicking one selects the project and flies to it. Projects with `coords: null` appear in a "Citywide" overlay panel instead. Pin CSS lives in a `<style>` tag in this file since Leaflet renders marker HTML outside React.
- `src/components/MapExplorer.jsx` is the default Projects view: the map plus a sidebar (desktop ≥900px, side by side) or stacked below the map (mobile). The sidebar lists projects, or shows the selected project's `ProjectCard` expanded.
- `src/components/panels.jsx` exports `UpdatesFeed` (all project updates across all projects, newest first, sorted by `sort` key) and `AboutTab` (static copy).

### Data flow

`App.jsx` filters `PROJECTS` in place (by category + search query over name/location/plain-English text) and passes the filtered list (memoized, so the map only re-frames when filters change) down to `MapExplorer` (map view, the default) or `ProjectCard` (list view). The map view widens the page container to 1180px; other views stay 640px. There is no global store; state changes flow one-directional from `App.jsx` down via props.

## Scope

Intentionally minimal: list + map of projects with status, updates, and source links. Email alerts / "Watch", the feedback form, and the email Lambda were deliberately removed to keep deployment static — don't re-add them unless asked. No analytics are enabled.
