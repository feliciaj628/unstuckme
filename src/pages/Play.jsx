import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";

const OPTIONS = [
  {
    to: "/bingo",
    emoji: "🎯",
    title: "Bingo",
    desc: "Complete rows of goals to win.",
  },
  {
    to: "/wheel",
    emoji: "🎡",
    title: "Task Wheel",
    desc: "Spin for a random task to tackle.",
  },
  {
    to: "/challenges",
    emoji: "🏆",
    title: "Challenges",
    desc: "Take on extra goals for bonus progress.",
  },
];

function Play() {
  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Make it a game: bingo, task wheel, challenges, and more to come!">
        Play
      </PageTitle>
      <div className="mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-6 px-6">
        {OPTIONS.map((opt) => (
          <Link
            key={opt.to}
            to={opt.to}
            className="card p-6 flex flex-col items-center text-center gap-3 transition-transform hover:-translate-y-1 hover:shadow-lg"
          >
            <span className="text-4xl">{opt.emoji}</span>
            <h2 className="font-bold text-lg text-main">{opt.title}</h2>
            <p className="text-sm text-soft">{opt.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default Play;
