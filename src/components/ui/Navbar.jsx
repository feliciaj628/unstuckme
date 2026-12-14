import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link, useLocation } from "react-router-dom";
import { useLowCheckIn } from "../../utils/roughDay";
import { useCalm } from "../../providers/calm";
import { useAuth } from "../../providers/auth";
import { signOut } from "../../lib/session";
import { isPreviewUser } from "../../lib/preview";
import Toggle from "../ui/Toggle";
import Popover from "../ui/Popover";

const linkClass = ({ isActive }) =>
  `text-base font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-all duration-150 ${
    isActive
      ? "text-(--nav-active) pill"
      : "text-(--nav-text) hover:text-(--nav-active) hover:pill hover:-translate-y-0.5"
  }`;

const PRIMARY = [
  { to: "/", label: "Home", end: true },
  { to: "/start", label: "Get Started" },
  { to: "/hub", label: "My Hub" },
  { to: "/projects", label: "Projects" },
];

// desktop "More" dropdown. calm mode keeps the top bar short: Play moves in
// here instead of disappearing
const moreLinks = (calmOn, preview) =>
  [
    { to: "/unstuck", label: "Unstuck (beta)", show: preview },
    { to: "/start-v2", label: "Get Started (v2)", show: preview },
    { to: "/braindump", label: "Brain Dump", show: true },
    { to: "/play", label: "Play", show: calmOn },
    { to: "/progress", label: "Progress", show: !calmOn },
    { to: "/settings", label: "Settings", show: true },
  ].filter((l) => l.show);

// phone nav page: every destination in one list
const sheetLinks = (calmOn, preview) => [
  ...PRIMARY,
  ...(preview
    ? [
        { to: "/unstuck", label: "Unstuck (beta)" },
        { to: "/start-v2", label: "Get Started (v2)" },
      ]
    : []),
  { to: "/play", label: "Play" },
  { to: "/braindump", label: "Brain Dump" },
  ...(calmOn ? [] : [{ to: "/progress", label: "Progress" }]),
  { to: "/settings", label: "Settings" },
];

const SM_QUERY = "(min-width: 640px)"; // Tailwind's sm breakpoint

const Navbar = () => {
  const calm = useCalm();
  const { user, ready } = useAuth();
  const location = useLocation();
  const lowToday = useLowCheckIn();
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  // phone nav page: Esc closes, the page behind doesn't scroll, focus moves
  // into the sheet and back to ☰ on close. widening past sm closes it, since
  // the sheet is phone-only and would leave the scroll lock behind
  useEffect(() => {
    if (!menuOpen) return;
    const menuButton = menuButtonRef.current;
    const onKeyDown = (e) => e.key === "Escape" && setMenuOpen(false);
    const mq = window.matchMedia(SM_QUERY);
    const onWide = (e) => e.matches && setMenuOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    mq.addEventListener("change", onWide);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      mq.removeEventListener("change", onWide);
      menuButton?.focus();
    };
  }, [menuOpen]);

  return (
    <nav>
      <div className="mx-auto max-w-6xl px-3 sm:px-6 py-2 sm:py-3 flex items-center gap-2">
        {/* phone: ☰ opens the full-screen nav page instead of a link row */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          className="sm:hidden w-10 h-10 -ml-1 flex items-center justify-center rounded-full text-(--nav-text) hover:pill cursor-pointer"
        >
          <svg
            viewBox="0 0 20 14"
            className="w-5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M1 1h18M1 7h18M1 13h18" />
          </svg>
        </button>

        <div className="hidden sm:flex items-center gap-2">
          {PRIMARY.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          {!calm.on && (
            <NavLink to="/play" className={linkClass}>
              Play
            </NavLink>
          )}
          {/* everything else under More */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className="text-base font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-all duration-150 text-(--nav-text) hover:text-(--nav-active) hover:pill hover:-translate-y-0.5 cursor-pointer"
            >
              More <span className="menu-caret">▾</span>
            </button>
            {/* click-away */}
            {moreOpen && (
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMoreOpen(false)}
              />
            )}
            {/* stays mounted so it can animate out; inert keeps the hidden
                links out of tab order */}
            <div
              data-open={moreOpen}
              inert={!moreOpen}
              className="menu-panel absolute left-0 top-full mt-1 z-20 card-solid p-2 flex flex-col min-w-40"
            >
              {moreLinks(calm.on, isPreviewUser(user)).map((l, i) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setMoreOpen(false)}
                  style={{ "--i": i }}
                  className={({ isActive }) =>
                    `text-sm px-3 py-2 rounded-md text-left ${
                      isActive
                        ? "pill font-semibold text-main"
                        : "text-soft hover:pill hover:text-main"
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {/* after a low energy/mood check-in: the Start small page (the
              rough-day ladder), from any other page */}
          {lowToday && location.pathname !== "/start-small" && (
            <Link
              to="/start-small"
              title="Low day? Start with small, easy steps"
              className="calm-chip rounded-full px-3 py-1 text-sm"
            >
              Start small
            </Link>
          )}
          {/* calm-mode switch, always reachable. the label is a <label> for
              the switch, so clicking the words flips it too */}
          <label className="calm-chip rounded-full px-3 py-1 flex items-center gap-2 cursor-pointer">
            <span className="text-sm hidden sm:inline">Calm Mode</span>
            <Toggle
              on={calm.on}
              onToggle={() => calm.setOn(!calm.on)}
              aria-label="Calm mode"
            />
          </label>
          {!ready ? (
            // session still loading: hold the space so "Log in" doesn't flash
            <span
              aria-hidden="true"
              className="button px-4 py-1.5 text-sm invisible"
            >
              Log in
            </span>
          ) : user ? (
            <Popover
              align="right"
              panelClassName="w-52"
              button={({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  title={user.email}
                  aria-label="Account menu"
                  className="w-8 h-8 rounded-full button text-sm font-bold cursor-pointer flex items-center justify-center"
                >
                  {(user.email?.[0] || "?").toUpperCase()}
                </button>
              )}
            >
              {({ close }) => (
                <div className="flex flex-col">
                  <p className="text-xs text-soft px-2 pb-1.5 truncate border-b border-soft mb-1">
                    {user.email}
                  </p>
                  <Link
                    to="/settings#account"
                    onClick={close}
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill text-main"
                  >
                    ⚙ Account settings
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      // flushes pending saves, signs out, clears local data
                      close();
                      await signOut();
                    }}
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer text-soft"
                  >
                    → Log out
                  </button>
                </div>
              )}
            </Popover>
          ) : (
            <Link
              to="/login"
              state={{ from: location }}
              className="button px-4 py-1.5 text-sm cursor-pointer"
            >
              Log in
            </Link>
          )}
        </div>
      </div>

      {/* phone nav page. portaled to <body> so theme nav decorations can't
          clip or stack over it; stays mounted so it can fade out, inert keeps
          the hidden links out of tab order */}
      {createPortal(
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          data-open={menuOpen}
          inert={!menuOpen}
          className="nav-sheet sm:hidden fixed inset-0 z-50 flex flex-col overflow-y-auto"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <span className="px-1 text-sm font-semibold text-soft">Menu</span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="w-10 h-10 flex items-center justify-center rounded-full text-main hover:pill cursor-pointer"
            >
              <svg
                viewBox="0 0 14 14"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M1 1l12 12M13 1L1 13" />
              </svg>
            </button>
          </div>
          <div className="flex flex-col gap-1 px-4 pt-2 pb-8">
            {sheetLinks(calm.on, isPreviewUser(user)).map((l, i) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMenuOpen(false)}
                style={{ "--i": i }}
                className={({ isActive }) =>
                  `text-xl font-bold px-4 py-3 rounded-xl ${
                    isActive
                      ? "pill text-(--nav-active)"
                      : "text-main hover:pill"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </nav>
  );
};

export default Navbar;
