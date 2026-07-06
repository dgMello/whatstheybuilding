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
 * 3. Add environment variables in the Amplify console
 *    (App settings → Environment variables):
 *      VITE_AIRTABLE_TOKEN, VITE_AIRTABLE_BASE_ID
 * 4. Uncomment and use fetchProjects() in App.jsx with a useEffect.
 *
 * NOTE: For a real launch, proxy this through an AWS Lambda function (a
 * Lambda Function URL is the simplest — no API Gateway needed) instead of
 * calling Airtable from the browser, so your token stays secret. Vite env
 * vars prefixed VITE_ are baked into the client bundle and are NOT secret.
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
 * 2. Create an AWS Lambda function that calls Buttondown's API server-side —
 *    never expose the key in the browser. Store the key in Lambda env vars
 *    (or Secrets Manager). Enable a Lambda Function URL with CORS allowing
 *    https://woburnworks.com, and paste that URL below.
 * 3. Lambda free tier (1M requests/month, permanent) makes this $0 at MVP scale.
 *
 * Until wired, the app stores the email in memory and shows a success toast,
 * which is fine for demoing but collects nothing. Wire this before launch.
 */
// Set via VITE_SUBSCRIBE_ENDPOINT (e.g. in Vercel/Amplify env vars) once the
// Lambda Function URL from infra/template.yaml is deployed — see README.
const SUBSCRIBE_ENDPOINT = import.meta.env.VITE_SUBSCRIBE_ENDPOINT || "";

export async function subscribeEmail(email, projectName) {
  if (!SUBSCRIBE_ENDPOINT) throw new Error("Subscribe endpoint not configured");
  const res = await fetch(SUBSCRIBE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "subscribe", email, tag: projectName }),
  });
  if (!res.ok) throw new Error(`Subscribe failed: ${res.status}`);
  return res.json();
}

/**
 * Feedback submissions go to the same Lambda with type: "feedback".
 * MVP behavior: the Lambda logs them to CloudWatch (log group
 * /aws/lambda/woburn-works-api) — check it weekly along with your data update.
 */
export async function sendFeedback(name, message) {
  if (!SUBSCRIBE_ENDPOINT) throw new Error("Feedback endpoint not configured");
  const res = await fetch(SUBSCRIBE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "feedback", name, message }),
  });
  if (!res.ok) throw new Error(`Feedback failed: ${res.status}`);
  return res.json();
}
