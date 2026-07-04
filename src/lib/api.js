// ---------------------------------------------------------------------------
// DATA & EMAIL WIRING — stubs for going live
//
// The MVP ships with static data from src/data/projects.js. When you're ready
// to update projects without redeploying, use one of the options below.
// ---------------------------------------------------------------------------

/**
 * OPTION A — Airtable (recommended)
 * 1. Create a base with a "Projects" table matching the fields in projects.js
 *    (name, agency, category, phase, cost, location, plain, funding) and an
 *    "Updates" table linked to it (date, sort, text).
 * 2. Create a read-only personal access token at airtable.com/create/tokens.
 * 3. Add to your Vercel project settings as environment variables:
 *      VITE_AIRTABLE_TOKEN, VITE_AIRTABLE_BASE_ID
 * 4. Uncomment and use fetchProjects() in App.jsx with a useEffect.
 *
 * NOTE: For a real launch, proxy this through a Vercel serverless function
 * instead of calling Airtable from the browser, so your token stays secret.
 */
export async function fetchProjects() {
  const token = import.meta.env.VITE_AIRTABLE_TOKEN;
  const baseId = import.meta.env.VITE_AIRTABLE_BASE_ID;
  if (!token || !baseId) {
    throw new Error("Airtable env vars not set — falling back to static data");
  }
  const res = await fetch(
    `https://api.airtable.com/v0/${baseId}/Projects?maxRecords=100`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error(`Airtable error: ${res.status}`);
  const json = await res.json();
  // Map Airtable records to the shape used in src/data/projects.js
  return json.records.map((r, i) => ({
    id: i + 1,
    name: r.fields.name,
    agency: r.fields.agency,
    category: r.fields.category,
    phase: r.fields.phase ?? 0,
    cost: r.fields.cost ?? "TBD",
    location: r.fields.location ?? "",
    plain: r.fields.plain ?? "",
    funding: r.fields.funding ?? "",
    updates: [], // fetch the linked Updates table separately if needed
  }));
}

/**
 * OPTION B — Email capture via Buttondown
 * 1. Create a free account at buttondown.com and get an API key.
 * 2. Create a Vercel serverless function (api/subscribe.js) that calls
 *    Buttondown's API server-side — never expose the key in the browser.
 * 3. Point this function at your deployed endpoint.
 *
 * Until wired, the app stores the email in memory and shows a success toast,
 * which is fine for demoing but collects nothing. Wire this before launch.
 */
export async function subscribeEmail(email, projectName) {
  const res = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, tag: projectName }),
  });
  if (!res.ok) throw new Error(`Subscribe failed: ${res.status}`);
  return res.json();
}
