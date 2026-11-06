import { Link } from "react-router-dom";
import PageTitle from "../ui/PageTitle";
import { CHALLENGES, formatTime } from "./challengeData";
import { useFavoriteChallenges } from "../../utils/favoriteChallenges";

// picker view: grid of challenge cards with best times. the ☆ on each card
// pins it to the Hub's Favorite challenges card
export default function ChallengePicker({ backTo, best, onPick }) {
  const { favorites, toggleFavorite } = useFavoriteChallenges();
  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl px-6 mb-4">
        <Link to={backTo} className="text-sm page-link">
          ← Back
        </Link>
      </div>
      <PageTitle subtitle="Pick one: small, timed, done.">
        Choose a challenge
      </PageTitle>
      <div className="mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4 px-6">
        {CHALLENGES.map((c) => {
          const starred = favorites.includes(c.id);
          return (
            <div key={c.id} className="relative">
              <button
                type="button"
                onClick={() => onPick(c)}
                className="card w-full h-full p-5 pr-12 flex items-center gap-4 text-left transition-transform hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
              >
                <span className="text-3xl">{c.emoji}</span>
                <div>
                  <h2 className="font-bold text-main">{c.title}</h2>
                  <p className="text-sm text-soft">{c.desc}</p>
                  {best[c.id] && (
                    <p className="text-xs text-faint mt-1">
                      Best: {formatTime(best[c.id])}
                    </p>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(c.id)}
                aria-pressed={starred}
                aria-label={`${starred ? "Unpin" : "Pin"} ${c.title} ${starred ? "from" : "to"} your Hub`}
                title={starred ? "Pinned to your Hub" : "Pin to your Hub"}
                className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-lg cursor-pointer transition-colors ${
                  starred ? "text-(--btn-bottom)" : "text-faint hover:text-soft"
                }`}
              >
                {starred ? "★" : "☆"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
