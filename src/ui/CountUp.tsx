import { useEffect, useRef, useState } from "react";
import { motionReduced } from "./theme";

/** Shows a number that rolls up to its new value after a big jump (a purchase, a reward). Small steady changes snap. */
export default function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const cur = useRef(value);
  useEffect(() => {
    const from = cur.current;
    const jump = Math.abs(value - from);
    if (motionReduced() || jump <= Math.max(1, Math.abs(from) * 0.04)) { cur.current = value; setShown(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 420);
      const e = 1 - Math.pow(1 - k, 3);
      cur.current = from + (value - from) * e;
      setShown(cur.current);
      if (k < 1) raf = requestAnimationFrame(step); else { cur.current = value; setShown(value); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}
