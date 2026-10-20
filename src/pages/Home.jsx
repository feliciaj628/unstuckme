import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import { useCalm } from "../providers/calm";

const PROJECTS = {
  to: "/projects",
  title: "Projects",
  desc: "Longer-running efforts with their own task lists.",
};

const PROGRESS = {
  to: "/progress",
  title: "Progress",
  desc: "See today's completions and this week's wins.",
};

function LinkCard({ to, title, desc }) {
  return (
    <Link
      to={to}
      className="card p-5 hover:brightness-110 hover:scale-[1.02] transition-all"
    >
      <div className="font-bold text-lg text-main">{title}</div>
      <div className="text-sm text-soft">{desc}</div>
    </Link>
  );
}

function Home() {
  const calm = useCalm();
  return (
    <div className="py-16 px-4">
      <PageTitle
        titleClassName="text-6xl"
        subtitle="Pick a spot to get started."
        className="mb-8"
      >
        unstuckme
      </PageTitle>

      <div className="mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4 px-4">
        <Link
          to="/hub"
          className="card p-5 hover:brightness-110 hover:scale-[1.02] transition-all sm:col-span-2"
        >
          <div className="font-bold text-lg text-main">My Hub</div>
          <div className="text-sm text-soft">
            Your customizable dashboard: goals, focus, and the week at a
            glance.
          </div>
        </Link>

        <Link
          to="/start"
          className="card p-5 block hover:brightness-110 hover:scale-[1.02] transition-all"
        >
          <h2 className="font-bold text-lg text-main">Feeling stuck?</h2>
          <p className="text-sm text-soft">
            Choose from a list of strategies to help you get started
          </p>
        </Link>

        {/* calm hides the game card and the bottom row, so Projects moves
            up into the empty slot beside Feeling stuck */}
        {calm.on ? (
          <LinkCard {...PROJECTS} />
        ) : (
          <Link
            to="/play"
            className="card p-5 block hover:brightness-110 hover:scale-[1.02] transition-all"
          >
            <h2 className="font-bold text-lg text-main">Make it a game!</h2>
            <p className="text-sm text-soft">
              Bingo, task wheel, and challenges
            </p>
          </Link>
        )}
      </div>

      {!calm.on && (
        <div className="mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4 px-4 mt-4">
          {[PROJECTS, PROGRESS].map((link) => (
            <LinkCard key={link.to} {...link} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;
