import { useEffect, useRef } from "react";
import { Flow } from "../../lib/flowEngine";
import { walkthroughs } from "../../data/walkthroughs";

const SKINS = ["blueprint", "nebula", "radar", "dots", "circuit", "paper"];

/**
 * A moving walkthrough from data/walkthroughs.ts. The player is plain DOM
 * code with its own timers, so React only gives it a box and clears it on
 * unmount.
 */
export function Walkthrough({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const def = walkthroughs[id];
    const el = box.current;
    if (!def || !el) return undefined;
    const skin = SKINS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % SKINS.length];
    el.replaceChildren(Flow.mount(Flow.parse(def), { skin }));
    return () => el.replaceChildren();
  }, [id]);

  return <div className="flow-wrap" ref={box} />;
}
