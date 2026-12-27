"use client";

import { useEffect, useState, type SetStateAction } from "react";

type Result<T> = {
  request: () => Promise<T>;
  attempt: number;
  data: T;
  error: string;
};

export function useRemoteData<T>(
  request: () => Promise<T>,
  initialData: T,
  fallback: string,
  delay = 0,
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const current = result?.request === request && result.attempt === attempt;

  useEffect(() => {
    let active = true;
    const run = () => {
      request().then(
        (data) => {
          if (active) setResult({ request, attempt, data, error: "" });
        },
        (error: unknown) => {
          if (active)
            setResult({
              request,
              attempt,
              data: initialData,
              error: error instanceof Error ? error.message : fallback,
            });
        },
      );
    };
    const timer = window.setTimeout(run, delay);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [request, attempt, delay, fallback, initialData]);

  const setData = (value: SetStateAction<T>) =>
    setResult((previous) => {
      const data =
        previous?.request === request && previous.attempt === attempt
          ? previous.data
          : initialData;
      return {
        request,
        attempt,
        data:
          typeof value === "function" ? (value as (data: T) => T)(data) : value,
        error: "",
      };
    });

  return {
    data: current ? result.data : initialData,
    error: current ? result.error : "",
    loading: !current,
    setData,
    reload: () => setAttempt((value) => value + 1),
  };
}
