// Mapbox *public* token — safe to ship in the browser bundle. It's restricted
// to woburnworks.com (+ the Amplify preview URL) in the Mapbox account's token
// settings, so it can't be used from other sites. Kept apart from mapbox.js so
// code that only calls Mapbox's web APIs (walk check routes, address search)
// doesn't pull in Mapbox GL.
export const MAPBOX_TOKEN =
  "pk.eyJ1IjoiZG91Z2xhcy1nci1tZWxsbyIsImEiOiJjbXczcDVneWswM3NiMnhwdHVyNzRydjRsIn0.TBRiiNqB21R0zyJL2g_eMg";
