import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { CITY, FEATURE_NOUNS, PLACE, joinList } from "./src/city.config.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const f = CITY.features;

// Fills the %NAME% placeholders in index.html (title, description, social
// preview, analytics) from city.config.js.
const HTML = {
  SITE_NAME: CITY.siteName,
  PLACE,
  DOMAIN: CITY.domain,
  FEATURES_CAP: cap(FEATURE_NOUNS),
  FEATURES_SHORT: FEATURE_NOUNS.replace(/^public /, ""),
  DESCRIPTION: `An independent guide to ${PLACE}: ${joinList(
    [
      "every public works project with plain-English status and a map",
      f.parks && "every park and playground",
      f.sidewalks && "which streets have sidewalks (and a walk check to any school or address)",
      f.snow && "neighbor reports of which streets are plowed during winter storms",
    ].filter(Boolean),
    true
  )}. Not run by the ${CITY.government}.`,
  OG_DESCRIPTION: `${cap(FEATURE_NOUNS)} in ${PLACE}, all in one place. ${joinList(
    [
      "See what's being built and when",
      f.parks && "find a park",
      f.sidewalks && "check the sidewalks on your walk",
      f.snow && "see if your street is plowed",
    ].filter(Boolean),
    true
  )}. An independent site, not the ${CITY.government.split(" of ")[0]}'s.`,
};

const cityHtml = {
  name: "city-html",
  transformIndexHtml(html) {
    return html
      .replace(
        "%ANALYTICS%",
        CITY.goatcounter
          ? `<script data-goatcounter="https://${CITY.goatcounter}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`
          : ""
      )
      .replace(/%([A-Z_]+)%/g, (m, k) => (k in HTML ? esc(HTML[k]) : m));
  },
};

export default defineConfig({
  plugins: [react(), cityHtml],
});
