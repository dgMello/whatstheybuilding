import { useEffect, useState } from "react";
import { PLOW_API_URL, fetchReports } from "../data/plow.js";

const EVERY_MS = 5 * 60_000;

// Whether snow reporting is open right now ({ active, event?, until? }), for the
// header's storm banner and the Home page. null until the first answer, and
// stays null if the API can't be reached (the banner just doesn't show).
export function useStorm() {
  const [storm, setStorm] = useState(null);
  useEffect(() => {
    if (!PLOW_API_URL) return;
    let alive = true;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      fetchReports().then(
        (d) => alive && setStorm(d.storm || null),
        () => {}
      );
    };
    check();
    const id = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return storm;
}
