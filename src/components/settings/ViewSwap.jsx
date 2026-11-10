import { useLayoutEffect, useRef, useState } from "react";

// wraps one view of a Settings drill-in (rows, a sub-page, a color pack).
// when viewKey changes, the new view fades in. the first view shows without
// animating, so opening a section doesn't double up on motion
export function ViewSwap({ viewKey, children }) {
  const [prevKey, setPrevKey] = useState(viewKey);
  const [moved, setMoved] = useState(false);
  if (viewKey !== prevKey) {
    setPrevKey(viewKey);
    setMoved(true);
  }
  const cls = moved ? "settings-in" : "";
  return (
    <div key={viewKey} className={cls}>
      {children}
    </div>
  );
}

// eases the container's height to its content's height, so swapping
// between a short and a tall view grows/shrinks instead of jumping.
// the overflow clip the animation needs is only on while it runs: left on,
// it cut card shadows off flat and drew a hard gray edge round the content.
// -mx-6 px-6 reaches out to the Section's own padding edge, so while it
// runs the sides aren't clipped flush against the cards' shadows either
export function AnimatedHeight({ children }) {
  const inner = useRef(null);
  const [height, setHeight] = useState(null);
  const [animating, setAnimating] = useState(false);

  useLayoutEffect(() => {
    const el = inner.current;
    let last = null;
    const ro = new ResizeObserver(() => {
      const next = el.offsetHeight;
      if (last !== null && next !== last) setAnimating(true);
      last = next;
      setHeight(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={`settings-motion -mx-6 px-6 transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        animating ? "overflow-hidden" : ""
      }`}
      style={{ height: height ?? "auto" }}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === "height") {
          setAnimating(false);
        }
      }}
    >
      <div ref={inner}>{children}</div>
    </div>
  );
}
