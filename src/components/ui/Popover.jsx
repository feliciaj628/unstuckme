import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function Popover({
  button,
  children,
  align = "left",
  panelClassName = "",
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const anchorRef = useRef(null);

  // portal the panel to <body> so widget containers with overflow-hidden
  // (collapse animation tracks) can't clip it
  const place = () => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom;
    // flip up when cramped below (~320px typical panel height)
    const flipUp = spaceBelow < 320 && rect.top > spaceBelow;
    setPos({
      top: flipUp ? undefined : rect.bottom + 8,
      bottom: flipUp ? window.innerHeight - rect.top + 8 : undefined,
      left: align === "right" ? undefined : rect.left,
      right: align === "right" ? window.innerWidth - rect.right : undefined,
    });
  };

  useEffect(() => {
    if (!open) return;
    place();
    const onKeyDown = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    // the panel is fixed-positioned, so it doesn't move with page scroll -
    // re-anchor it or it drifts away from its button
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={anchorRef}>
      {button({ open, toggle: () => setOpen((o) => !o) })}

      {open &&
        pos &&
        createPortal(
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <div
              className={`fixed z-20 max-h-[75vh] overflow-y-auto panel border border-(--card-border) rounded-xl shadow-xl p-3 ${panelClassName}`}
              style={pos}
            >
              {typeof children === "function"
                ? children({ close: () => setOpen(false) })
                : children}
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}
