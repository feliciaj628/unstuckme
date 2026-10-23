import { useState, useEffect } from "react";
import { NavLink, Link } from "react-router-dom";
import { useCalm } from "../../providers/calm";
import { useAuth } from "../../providers/auth";
import { supabase } from "../../lib/supabase";
import { flushSettings } from "../../utils/settingsSync";
import Toggle from "../ui/Toggle";
import Popover from "../ui/Popover";

const linkClass = ({ isActive }) =>
  `text-sm sm:text-base font-bold px-2 sm:px-3 py-1.5 rounded-full whitespace-nowrap transition-all duration-150 ${
    isActive
      ? "text-(--nav-active) pill"
      : "text-(--nav-text) hover:text-(--nav-active) hover:pill hover:-translate-y-0.5"
  }`;

const Navbar = () => {
  const calm = useCalm();
  const { user } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);
  return (
    <nav>
      {/* phone: links scroll sideways on their own row under the calm switch
          and login, instead of wrapping into two-line labels. More sits
          outside the scroller so it never ends up off-screen */}
      <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-1.5 pb-2 sm:py-3 flex items-center justify-between flex-wrap gap-x-2 gap-y-1 sm:gap-y-2">
        <div className="order-2 sm:order-none w-full sm:w-auto flex items-center gap-1 sm:gap-2">
        <div className="flex-1 min-w-0 flex items-center gap-1 sm:gap-2 overflow-x-auto sm:overflow-visible -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/start" className={linkClass}>
            Get Started
          </NavLink>
          <NavLink to="/hub" className={linkClass}>
            My Hub
          </NavLink>
          <NavLink to="/projects" className={linkClass}>
            Projects
          </NavLink>
          {!calm.on && (
            <NavLink to="/play" className={linkClass}>
              Play
            </NavLink>
          )}
        </div>
          {/* everything else under More */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className="text-sm sm:text-base font-bold px-2 sm:px-3 py-1.5 rounded-full whitespace-nowrap transition-all duration-150 text-(--nav-text) hover:text-(--nav-active) hover:pill hover:-translate-y-0.5 cursor-pointer"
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
                links out of tab order. anchored right on phones so it can't
                push the page wider than the screen */}
            <div
              data-open={moreOpen}
              inert={!moreOpen}
              className="menu-panel fixed sm:absolute right-3 sm:right-auto sm:left-0 top-auto sm:top-full mt-1 z-20 card-solid p-2 flex flex-col min-w-40"
            >
              {[
                { to: "/braindump", label: "Brain Dump", show: true },
                // calm mode keeps the top bar short: Play moves in here
                // instead of disappearing
                { to: "/play", label: "Play", show: calm.on },
                { to: "/progress", label: "Progress", show: !calm.on },
                { to: "/settings", label: "Settings", show: true },
              ]
                .filter((l) => l.show)
                .map((l, i) => (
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

        <div className="order-1 sm:order-none ml-auto flex items-center gap-2 sm:gap-3">
          {/* calm-mode switch, always reachable. the label is a <label> for
              the switch, so clicking the words flips it too */}
          <label className="calm-chip rounded-full px-3 py-1 flex items-center gap-2 cursor-pointer">
            <span className="text-sm hidden sm:inline">
              Calm Mode
            </span>
            <Toggle
              on={calm.on}
              onToggle={() => calm.setOn(!calm.on)}
              aria-label="Calm mode"
            />
          </label>
          {user ? (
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
                  <p className="text-xs text-soft px-2 pb-1.5 truncate border-b border-blue-100 mb-1">
                    {user.email}
                  </p>
                  <Link
                    to="/settings"
                    onClick={close}
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill text-main"
                  >
                    ⚙ Account settings
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      // upload pending settings while the session is still
                      // valid; signOut after the flush resolves or gives up
                      await flushSettings();
                      supabase?.auth.signOut();
                      close();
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
              className="button px-4 py-1.5 text-sm cursor-pointer"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
