import { useEffect, useState } from "react";

export interface Track {
  id: number;
  name: string;
  country: string | null;
}

export function useTracks() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tracks")
      .then((res) => res.json())
      .then((data: Track[]) => {
        setTracks(data);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return { tracks, loading, error };
}
