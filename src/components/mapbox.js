import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

// Mapbox *public* token — safe to ship in the browser bundle. It's restricted
// to woburnworks.com (+ the Amplify preview URL) in the Mapbox account's token
// settings, so it can't be used from other sites.
mapboxgl.accessToken =
  "pk.eyJ1IjoiZG91Z2xhcy1nci1tZWxsbyIsImEiOiJjbXczcDVneWswM3NiMnhwdHVyNzRydjRsIn0.TBRiiNqB21R0zyJL2g_eMg";

// Mapbox Standard style (3D buildings, smooth vector zoom), muted via the
// "faded" theme so the map's own colors (pins, park outlines, plow status) stand out.
export const STYLE = "mapbox://styles/mapbox/standard";
export const BASEMAP_CONFIG = { theme: "faded", lightPreset: "day", showPointOfInterestLabels: false };

export function applyBasemapConfig(map) {
  try {
    Object.entries(BASEMAP_CONFIG).forEach(([k, v]) => map.setConfigProperty("basemap", k, v));
  } catch {
    // Style without the Standard "basemap" import: keep its default look.
  }
}

export default mapboxgl;
