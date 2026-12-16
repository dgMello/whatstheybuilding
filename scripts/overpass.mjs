// Shared Overpass API client for the OpenStreetMap download scripts
// (fetch-streets.mjs, fetch-park-outlines.mjs).
//
// The public Overpass servers are often busy or broken: they answer with
// HTTP 502/504, or with HTTP 200 and an HTML/XML error page instead of JSON.
// So: try each server, treat anything that isn't JSON as a failure, then back
// off and go round again.

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const BACKOFF_SECONDS = [0, 10, 30, 60];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function overpass(query, userAgent) {
  let lastErr;
  for (const wait of BACKOFF_SECONDS) {
    if (wait) {
      console.warn(`  all servers busy, retrying in ${wait}s…`);
      await sleep(wait * 1000);
    }
    for (const url of ENDPOINTS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": userAgent },
          body: "data=" + encodeURIComponent(query),
        });
        if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
        const text = await res.text();
        if (!text.trimStart().startsWith("{")) throw new Error(`${url} → not JSON (server error page)`);
        const data = JSON.parse(text);
        // A query that ran out of time or memory still returns 200 with a remark.
        if (data.remark && /error|timed out|out of memory/i.test(data.remark)) {
          throw new Error(`${url} → ${data.remark.trim()}`);
        }
        return data;
      } catch (e) {
        lastErr = e;
        console.warn(`  ${e.message}`);
      }
    }
  }
  throw lastErr;
}
