import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncDataState<T> =
  | { status: "loading"; data: T | null; error: null }
  | { status: "ready"; data: T; error: null }
  | { status: "error"; data: T | null; error: string };

export function useAsyncData<T>(loader: () => Promise<{ data: T | null; error: string | null }>, deps: readonly unknown[] = []) {
  const [state, setState] = useState<AsyncDataState<T>>({ status: "loading", data: null, error: null });
  const active = useRef(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const refresh = useCallback(async () => {
    setState((current) => ({ status: "loading", data: current.data, error: null }) as AsyncDataState<T>);
    const result = await loaderRef.current();
    if (!active.current) return;
    if (result.error || result.data === null) {
      setState({ status: "error", data: result.data, error: result.error ?? "No data is available." });
    } else {
      setState({ status: "ready", data: result.data, error: null });
    }
  }, []);

  useEffect(() => {
    active.current = true;
    void refresh();
    return () => { active.current = false; };
  }, deps);

  return { ...state, refresh };
}
