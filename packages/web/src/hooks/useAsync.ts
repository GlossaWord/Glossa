import { useCallback, useEffect, useState } from "react";

type State<T> = { status: "loading" } | { status: "error"; error: unknown } | { status: "ok"; data: T };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    run().then(
      (data) => live && setState({ status: "ok", data }),
      (error) => live && setState({ status: "error", error }),
    );
    return () => { live = false; };
  }, [run, tick]);
  return { state, retry: () => setTick((t) => t + 1) };
}
