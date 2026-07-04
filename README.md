# Woburn Works

Every public works project in Woburn, MA — in plain English. Live at [woburnworks.com](https://woburnworks.com).

Part of the **whatstheybuilding** project: making local government construction and capital projects legible to the residents who pay for them.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Deploy to Vercel (first time)

1. Push this repo to GitHub.
2. Go to vercel.com → **Add New Project** → import `dgMello/whatstheybuilding`.
3. Vercel auto-detects Vite. Accept the defaults and click **Deploy**.
4. In the project's **Settings → Domains**, add `woburnworks.com` and `www.woburnworks.com`.
5. Add the DNS records Vercel shows you at your domain registrar. HTTPS is automatic.

Every `git push` to `main` after this auto-deploys.

## Updating project data (the weekly job)

All project data lives in `src/data/projects.js`. To add a project or post an update, edit that file and push. Sources to check weekly:

- City of Woburn engineering department — proposed & current construction projects page
- City Council agendas and minutes (capital appropriations, project votes)
- Capital Improvement Plan PDFs (annual)
- MassDOT project database (state projects in Woburn)
- Woburn Patch / Daily Times Chronicle for status news

Update format: add an entry to the project's `updates` array with a human-readable `date`, a numeric `sort` key (YYYYMMDD), and plain-English `text`. Adjust `phase` (0=Planning, 1=Design, 2=Construction, 3=Complete) when status changes.

## Before public launch — wiring checklist

- [ ] **Email capture**: the Watch button currently stores emails in memory only. Wire it to Buttondown/Mailchimp via a serverless function — see `src/lib/api.js` (Option B).
- [ ] **Feedback form**: currently shows a toast only. Point it at a Formspree endpoint or serverless function so submissions reach you.
- [ ] **Analytics**: enable Vercel Analytics (one click in dashboard) or add Plausible, so you can track the validation targets (~200 visitors, ~30 watchers in 2 months).
- [ ] **Data without redeploys (optional)**: move projects to Airtable — see `src/lib/api.js` (Option A).
- [ ] **Real map (later)**: replace the stylized SVG in `MapView.jsx` with Mapbox GL once projects have real lat/lng coordinates.

## Structure

```
src/
  data/projects.js      ← the "database" — edit this weekly
  lib/api.js            ← Airtable + email wiring stubs
  components/
    shared.jsx           ← Badge, PhaseRoad, SectionLabel
    ProjectCard.jsx
    MapView.jsx          ← stylized SVG map of Woburn
    panels.jsx           ← EmailModal, UpdatesFeed, AboutTab
  App.jsx                ← tabs, filters, state
```
