import { useState } from "react";
import { useToday } from "../../utils/useToday";

// whole days since the epoch for the local date, so the quote changes at
// local midnight and steps forward one each day
const dayNumber = (d) =>
  Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

// today's favorite quote, under the Hub's page title: a different one each
// day (rotating through the saved list in order), with ‹ › to flip through
// the rest. items: the Hub's useLocalList("hubQuotes") list, shared with the
// Favorite quotes editor where quotes are added and removed. action: shown
// beside the capsule (Customize's "✎ Edit quotes"), even with no quotes yet
export default function HubQuote({ items, action }) {
  const today = dayNumber(useToday());
  // arrow steps from today's quote; a new day starts back at that day's quote
  const [stepped, setStepped] = useState({ day: today, n: 0 });
  const steps = stepped.day === today ? stepped.n : 0;
  if (items.length === 0 && !action) return null;
  if (items.length === 0) {
    return <div className="flex justify-center mb-8 -mt-6">{action}</div>;
  }

  const count = items.length;
  // ((x % n) + n) % n keeps stepping back past the first quote positive
  const index = (((today + steps) % count) + count) % count;
  const q = items[index];
  const many = count > 1;
  const step = (by) => setStepped({ day: today, n: steps + by });
  const arrow =
    "shrink-0 w-6 h-6 rounded-full text-soft hover:text-main hover:bg-(--pill-hover) flex items-center justify-center text-base leading-none cursor-pointer transition-colors";

  // a glass capsule under the date: quote, author and arrows on one line
  // (long quotes wrap inside it)
  return (
    <div className="flex flex-wrap justify-center items-center gap-2 mb-8 -mt-6">
      <figure className="pill inline-flex items-center gap-2 max-w-2xl rounded-full px-3 py-1.5 shadow-sm">
        {many && (
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous quote"
            className={arrow}
          >
            ‹
          </button>
        )}
        <span
          className="min-w-0 text-sm text-main leading-snug"
          aria-live="polite"
        >
          <blockquote className="inline">{q.text}</blockquote>
          {q.author && (
            <figcaption className="inline text-xs text-soft whitespace-nowrap">
              {" "}
              — {q.author}
            </figcaption>
          )}
        </span>
        {many && (
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next quote"
            className={arrow}
          >
            ›
          </button>
        )}
      </figure>
      {action}
    </div>
  );
}
