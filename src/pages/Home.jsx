import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import Chevron from "../components/ui/Chevron";
import { useCalm } from "../providers/calm";

// 24px line icons, drawn in currentColor
const GLYPHS = {
  hub: (
    <>
      <rect x="3.5" y="3.5" width="7" height="9" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1.8" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1.8" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="1.8" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.2 8.8l-1.9 4.5-4.5 1.9 1.9-4.5z" />
    </>
  ),
  dice: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      {[
        [8.5, 8.5],
        [15.5, 8.5],
        [12, 12],
        [8.5, 15.5],
        [15.5, 15.5],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="1.25"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </>
  ),
  folder: (
    <path d="M3.5 7.5a2 2 0 0 1 2-2h3.6l2 2.2h7.4a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  ),
  arrow: <path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5" />,
  chart: (
    <>
      <path d="M4 19.5h16" />
      <path d="M5 15l4.5-4.5 3.5 3 6-6" />
      <path d="M14.5 7.5H19V12" />
    </>
  ),
};

function Icon({ name, className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {GLYPHS[name]}
    </svg>
  );
}

function Badge({ icon }) {
  return (
    <span
      className="home-badge w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
    >
      <Icon name={icon} />
    </span>
  );
}

const HUB = {
  to: "/hub",
  icon: "hub",
  title: "My Hub",
  short: "Your dashboard",
  desc: "Your customizable dashboard: goals, focus, and the week at a glance.",
};

const STUCK = {
  to: "/start",
  icon: "compass",
  title: "Feeling stuck?",
  short: "Pick a strategy to help you start",
  desc: "Choose from a list of strategies to help you get started",
};

const PLAY = {
  to: "/play",
  icon: "dice",
  title: "Make it a game!",
  short: "Bingo, wheel, challenges",
  desc: "Bingo, task wheel, and challenges",
};

const PROJECTS = {
  to: "/projects",
  icon: "folder",
  title: "Projects",
  short: "Longer efforts",
  desc: "Longer-running efforts with their own task lists.",
};

const PROGRESS = {
  to: "/progress",
  icon: "chart",
  title: "Progress",
  short: "This week's wins",
  desc: "See today's completions and this week's wins.",
};

// wide-screen row card: badge, title + blurb, chevron
function LinkCard({ to, icon, title, desc, wide }) {
  return (
    <Link
      to={to}
      className={`card ${wide ? "col-span-2" : ""} flex items-center gap-4 p-5 transition-transform hover:-translate-y-1 active:scale-[0.98]`}
    >
      <Badge icon={icon} />
      <div className="min-w-0 flex-1">
        <h2 className="font-bold leading-snug text-main">{title}</h2>
        <p className="mt-0.5 text-sm leading-snug text-soft">{desc}</p>
      </div>
      <Chevron open={false} className="w-3.5! h-3.5! text-soft" />
    </Link>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

// phones: a left-aligned greeting, Feeling stuck? as the one lead card, then
// the other destinations as a 2x2 grid of shortcut tiles with short blurbs
function PhoneHome({ shortcuts }) {
  return (
    // fills the screen under the navbar (and the guest note, when shown)
    // and centers the content, a little above true center (bigger bottom
    // padding) so it reads balanced
    <div className="min-h-[calc(100dvh-7rem)] flex flex-col justify-center px-5 pt-6 pb-16">
      <header>
        <p className="page-subtitle text-sm font-semibold">unstuckme</p>
        <h1 className="page-title title-font text-4xl leading-tight mt-0.5">
          <span className="page-title-text">{greeting()}</span>
        </h1>
      </header>
      <Link
        to={STUCK.to}
        className="card mt-6 flex items-center gap-4 p-5 transition-transform active:scale-[0.98]"
      >
        <span className="home-badge w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center">
          <Icon name={STUCK.icon} className="w-6 h-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-lg leading-snug text-main">
            {STUCK.title}
          </h2>
          <p className="text-sm text-soft">{STUCK.short}</p>
        </div>
        <Icon name="arrow" className="w-5 h-5 shrink-0 text-soft" />
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {shortcuts.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="card min-h-34 p-4 flex flex-col justify-between gap-3 transition-transform active:scale-[0.97]"
          >
            <Badge icon={l.icon} />
            <div>
              <h2 className="font-bold leading-snug text-main">{l.title}</h2>
              <p className="text-xs text-soft">{l.short}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

// sm and up: centered title, Hub across the top, the rest in two columns
function WideHome({ links }) {
  return (
    <div className="px-4 py-16">
      <PageTitle
        titleClassName="text-6xl"
        subtitle="Pick a spot to get started."
        className="mb-10"
      >
        unstuckme
      </PageTitle>

      <div className="mx-auto max-w-3xl grid grid-cols-2 gap-4 px-4">
        <LinkCard {...HUB} wide />
        {links.map((link) => (
          <LinkCard key={link.to} {...link} />
        ))}
      </div>
    </div>
  );
}

function Home() {
  const calm = useCalm();
  // calm hides the game and Progress
  const rest = calm.on ? [PROJECTS] : [PLAY, PROJECTS, PROGRESS];
  // both layouts are rendered and swapped by CSS at sm, so there's no
  // resize listener and the wide one's PageTitle always sets the tab title
  return (
    <>
      <div className="sm:hidden">
        <PhoneHome shortcuts={[HUB, ...rest]} />
      </div>
      <div className="hidden sm:block">
        <WideHome links={[STUCK, ...rest]} />
      </div>
    </>
  );
}

export default Home;
