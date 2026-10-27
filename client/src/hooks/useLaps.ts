import { useEffect, useState } from "react";

export interface Lap {
  id: number;
  season: string;
  week: number;
  my_laptime_ms: number;
  benchmark_laptime_ms: number;
  gap_percent: number;
  setup_type: string;
  car: string;
  car_class: string;
  track: string;
  track_country: string | null;
}

interface Filters {
  season?: string;
  car_class?: string;
  car?: string;
  track?: string;
}

function buildQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.season) params.set("season", filters.season);
  if (filters.car_class) params.set("car_class", filters.car_class);
  if (filters.car) params.set("car", filters.car);
  if (filters.track) params.set("track", filters.track);
  const qs = params.toString();
  return qs ? `/api/laps?${qs}` : "/api/laps";
}

export function useLaps(filters: Filters = {}) {
  const [laps, setLaps] = useState<Lap[]>([]);
  const [loading, setLoading] = useState(true);
  const url = buildQuery(filters);

  useEffect(() => {
    setLoading(true);
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        setLaps(data);
        setLoading(false);
      });
  }, [url]);

  return { laps, loading };
}
