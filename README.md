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

Update format: add an entry to the project's `updates` array with a human-readable `date`, a numeric `sort` key (YYYYMMDD), and plain-English `text`. Adjust `phase` (0=Planning, 1=Design, 2=Construction, 3=Complete) when status changes.

## Infrastructure as code (CloudFormation)

The entire stack lives in `infra/template.yaml`: the Amplify app, `main` branch,
woburnworks.com domain association, and a Lambda Function URL that handles both
email subscriptions (proxied to Buttondown) and feedback-form submissions
(logged to CloudWatch).

```bash
aws cloudformation deploy \
  --template-file infra/template.yaml \
  --stack-name woburn-works \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
      GitHubAccessToken=<github PAT with repo scope> \
      ButtondownApiKey=<optional — omit to wire later>
```

After deploy, grab the `ApiEndpoint` output and set it as the
`VITE_SUBSCRIBE_ENDPOINT` environment variable in your hosting provider
(Vercel/Amplify → Project settings → Environment variables), then redeploy.
Alternatively, paste it directly into `SUBSCRIBE_ENDPOINT` in `src/lib/api.js`.
If you skip the Buttondown key, the Lambda still logs every signup to
CloudWatch so no emails are lost.

## Before public launch — wiring checklist

- [x] **Email capture**: the Watch button calls `subscribeEmail()` (`src/lib/api.js`), which POSTs to the Lambda Function URL in `infra/template.yaml`, proxied to Buttondown. Deploy the stack and set `VITE_SUBSCRIBE_ENDPOINT` to go live — until then it fails silently and the app still works locally in-memory.
- [ ] **Feedback form**: currently shows a toast only. Point it at a Formspree endpoint or a second Lambda (or reuse the subscribe Lambda with a `type` field) so submissions reach you.
- [ ] **Analytics**: add Plausible (simple script tag in `index.html`) or CloudWatch RUM, so you can track the validation targets (~200 visitors, ~30 watchers in 2 months).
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
