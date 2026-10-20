import { useEffect, useState } from "react";

// live "today" for daily-resets: components re-render when the day rolls
// over, even if the tab stays open overnight
export function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => {
      setToday((prev) => {
        const now = new Date();
        return now.toDateString() === prev.toDateString() ? prev : now;
      });
    }, 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return today;
}
