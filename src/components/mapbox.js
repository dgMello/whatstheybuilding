import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MAPBOX_TOKEN } from "./mapboxToken.js";

mapboxgl.accessToken = MAPBOX_TOKEN; // public, URL-restricted: see mapboxToken.js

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
