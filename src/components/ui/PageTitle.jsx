import { Children, isValidElement, useEffect } from "react";
import { APP_NAME, setBaseTitle } from "../../utils/useTitleTimer";

// plain text of the title, for the browser tab (elements are flattened)
function textOf(node) {
  return Children.toArray(node)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : isValidElement(child)
          ? textOf(child.props.children)
          : "",
    )
    .join("")
    .trim();
}

// Shared page header: gradient sticker title in the title font with an accent
// bar, optional subtitle line in the body font, and an optional action pinned
// to the right. Keeps the title centered even with an action present - the
// action is absolutely placed. `emoji` renders outside the gradient-clipped
// text so it keeps its colors. `docTitle` overrides the tab title text
// (defaults to the title's plain text, as "Title · unstuckme").
export default function PageTitle({
  children,
  emoji,
  subtitle,
  action,
  className = "",
  titleClassName = "",
  docTitle,
}) {
  const text = docTitle ?? textOf(children);
  useEffect(() => {
    setBaseTitle(
      !text || text === APP_NAME ? APP_NAME : `${text} · ${APP_NAME}`,
    );
    return () => setBaseTitle(APP_NAME);
  }, [text]);

  return (
    <div className={`relative text-center ${className || "mb-10"}`}>
      {/* z-10: the title's entrance animation gives the h1 its own layer,
          painted after this slot, and the full-width h1 would otherwise
          sit on top of the action and swallow its clicks */}
      {action && <div className="absolute right-0 top-0 z-10">{action}</div>}
      <h1
        className={`page-title title-font text-5xl leading-tight ${titleClassName}`}
      >
        {emoji && <span className="mr-2">{emoji}</span>}
        <span className="page-title-text">{children}</span>
      </h1>
      <span className="title-accent" aria-hidden="true" />
      {subtitle && (
        <p className="page-subtitle mt-3">
          {subtitle}
        </p>
      )}
    </div>
  );
}
