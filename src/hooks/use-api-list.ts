"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchApiList } from "@/lib/home-data";

type ListState<T> = {
  key: string;
  items: T[];
  error: string | null;
};

export function useApiList<T>(
  path: string,
  keys: string[],
  normalize: (record: Record<string, unknown>, index: number) => T,
) {
  const [state, setState] = useState<ListState<T>>({
    key: "",
    items: [],
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${path}:${attempt}`;

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    let active = true;

    fetchApiList(path, keys, normalize)
      .then((items) => {
        if (active) setState({ key: requestKey, items, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          key: requestKey,
          items: [],
          error: error instanceof Error ? error.message : "Unable to load this section.",
        });
      });

    return () => {
      active = false;
    };
  }, [keys, normalize, path, requestKey]);

  const isCurrent = state.key === requestKey;
  return {
    items: isCurrent ? state.items : [],
    error: isCurrent ? state.error : null,
    isLoading: !isCurrent,
    retry,
  };
}
