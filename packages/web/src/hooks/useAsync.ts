import { useEffect, useRef, useState } from "react";

type State<T> = { status: "loading" } | { status: "error"; error: unknown } | { status: "ok"; data: T };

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
    void Promise.resolve()
      .then(() => {
        if (live) setState({ status: "loading" });
        return fnRef.current();
      })
      .then(
        (data) => live && setState({ status: "ok", data }),
        (error) => live && setState({ status: "error", error }),
      );
    return () => {
      live = false;
    };
  }, [depKey, tick]);
  return { state, retry: () => setTick((t) => t + 1) };
}
