import { useEffect, useState } from "react";
import exported from "../export/pitwall.json";

export interface Lap {
  id: number;
  season: string;
  week: number | null;
  my_laptime_ms: number;
  benchmark_laptime_ms: number;
  gap_percent: number;
  setup_type: string | null;
  car: string;
  car_class: string | null;
  track: string;
  track_country: string | null;
}

interface Filters {
  season?: string;
  car_class?: string;
  car?: string;
  track?: string;
}

// Typed as Lap[] so a change to the export's shape fails the type check.
const EXPORTED_LAPS: Lap[] = exported.laps;

function buildQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.season) params.set("season", filters.season);
  if (filters.car_class) params.set("car_class", filters.car_class);
  if (filters.car) params.set("car", filters.car);
  if (filters.track) params.set("track", filters.track);
  const qs = params.toString();
  return qs ? `/api/laps?${qs}` : "/api/laps";
}

// While editing: the live API, so a saved lap shows at once.
function useApiLaps(filters: Filters = {}) {
  const [laps, setLaps] = useState<Lap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const url = buildQuery(filters);

  useEffect(() => {
    // Set by the cleanup, so a superseded fetch can't overwrite a newer one.
    let stale = false;
    setLoading(true);
    setError(null);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (stale) return;
        setLaps(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (stale) return;
        setError(String(err));
        setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [url]);

  return { laps, loading, error };
}

// The published site: the export, bundled at build time, filtered as the API would.
function useExportedLaps(filters: Filters = {}) {
  const laps = EXPORTED_LAPS.filter(
    (lap) =>
      (!filters.season || lap.season === filters.season) &&
      (!filters.car_class || lap.car_class === filters.car_class) &&
      (!filters.car || lap.car === filters.car) &&
      (!filters.track || lap.track === filters.track),
  );
  return { laps, loading: false, error: null as string | null };
}

// Vite replaces import.meta.env.DEV with a constant, so the build drops useApiLaps.
export const useLaps = import.meta.env.DEV ? useApiLaps : useExportedLaps;
