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

- `src/data/projects.js` is the "database": exports `PROJECTS` (the array of project records), `CATEGORIES`, `PHASES` (`Planning`/`Design`/`Construction`/`Complete`, index 0-3), `PHASE_COLORS`, and `COORDS` (hand-placed x/y positions for each project on the stylized SVG map, keyed by project `id`). This file is meant to be hand-edited weekly to add projects or push status updates — see the "Updating project data" section in README.md for the exact update format (`updates` array entries need `date`, a numeric `sort` key as `YYYYMMDD`, and plain-English `text`; `phase` is adjusted as status changes; `links` is an array of hand-curated `{ label, url }` source links; optional `newsQuery` and `massdotProject` fields generate extra links via `projectLinks()` in the same file).
- `src/App.jsx` owns all top-level state (tab, category filter, search query, list/map view, selected project) and renders the whole page inline — there's no router; "tabs" (`Projects` / `Updates` / `About`) are just conditional renders driven by `useState`. Styling throughout the codebase is inline `style={{...}}` objects, not CSS files or a CSS-in-JS library.
- `src/components/shared.jsx` holds small reusable pieces used across components: `condensed` (the Barlow Condensed font style object), `Badge`, `SectionLabel`, `PhaseRoad` (the phase-progress bar).
- `src/components/ProjectCard.jsx` renders a single project (badges, plain-English summary, phase road, expandable updates + funding + "Learn more" links).
- `src/components/MapView.jsx` renders a hand-drawn stylized SVG map of Woburn (not a real geographic map — positions come from `COORDS` in projects.js, placed by eye). Clicking a diamond marker selects a project. Replacing this with real Mapbox GL + lat/lng is a known pre-launch TODO.
- `src/components/panels.jsx` exports `UpdatesFeed` (all project updates across all projects, newest first, sorted by `sort` key) and `AboutTab` (static copy).

### Data flow

`App.jsx` filters `PROJECTS` in place (by category + search query over name/location/plain-English text) and passes the filtered list down to `ProjectCard` (list view) or `MapView` (map view). There is no global store; state changes flow one-directional from `App.jsx` down via props.

## Scope

Intentionally minimal: list + map of projects with status, updates, and source links. Email alerts / "Watch", the feedback form, and the email Lambda were deliberately removed to keep deployment static — don't re-add them unless asked. The map is a stylized SVG, not a real geographic map; no analytics are enabled.
