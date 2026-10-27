import { useEffect, useState } from "react";

export interface Car {
  id: number;
  name: string;
  class: string | null;
}

export function useCars() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cars")
      .then((res) => res.json())
      .then((data: Car[]) => {
        setCars(data);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return { cars, loading, error };
}
