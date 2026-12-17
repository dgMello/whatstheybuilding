// Mapbox *public* token — safe to ship in the browser bundle. Set in
// city.config.js and restricted to the site's domain (+ its Amplify preview
// URL) in the Mapbox account's token settings, so it can't be used from other
// sites. Kept apart from mapbox.js so code that only calls Mapbox's web APIs
// (walk check routes, address search) doesn't pull in Mapbox GL.
import { CITY } from "../city.config.js";

export const MAPBOX_TOKEN = CITY.mapboxToken;
