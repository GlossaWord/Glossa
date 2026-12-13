import { useCallback, useEffect, useRef, useState } from "react";
import { setPendingContext, withRequestContext } from "../api/http";

type State<T> = { status: "loading" } | { status: "error"; error: unknown } | { status: "ok"; data: T };

export function useMountedScope() {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return useCallback(
    <T,>(expectedToken: string | null | undefined, fn: () => Promise<T>, signal?: AbortSignal): Promise<T> =>
      withRequestContext({ expectedToken, signal, ownsNavigation: () => mounted.current }, fn),
    [],
  );
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const depKey = JSON.stringify(deps);
  useEffect(() => {
    let live = true;
    const ac = new AbortController();
    void Promise.resolve()
      .then(() => {
        if (!live) return new Promise<T>(() => {});
        setState({ status: "loading" });
        setPendingContext({ signal: ac.signal, ownsNavigation: () => live });
        try {
          return fnRef.current();
        } finally {
          setPendingContext(undefined);
        }
      })
      .then(
        (data) => live && setState({ status: "ok", data }),
        (error) => live && setState({ status: "error", error }),
      );
    return () => {
      live = false;
      ac.abort();
    };
  }, [depKey, tick]);
  return { state, retry: () => setTick((t) => t + 1) };
}
