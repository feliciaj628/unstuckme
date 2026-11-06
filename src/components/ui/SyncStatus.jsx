import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  supabase,
  getSaveStatus,
  subscribeSaveStatus,
  retrySaves,
} from "../../lib/supabase";
import { SETTINGS_PULLED_EVENT } from "../../utils/settingsSync";
import { GUEST_NOTE_KEY } from "../../utils/guestData";
import { useAuth } from "../../providers/auth";

// small corner badge: "Saving…", a brief "Saved", or a lasting "Couldn't
// save" with Retry. also offers a refresh when settings changed on another
// device (the page no longer reloads by itself mid-task)
export default function SyncStatus() {
  const [status, setStatus] = useState(getSaveStatus);
  const [justSaved, setJustSaved] = useState(false);
  const [settingsChanged, setSettingsChanged] = useState(false);

  useEffect(() => {
    let timer;
    const unsubscribe = subscribeSaveStatus(() => {
      const next = getSaveStatus();
      setStatus(next);
      clearTimeout(timer);
      setJustSaved(next === "saved");
      if (next === "saved") timer = setTimeout(() => setJustSaved(false), 2000);
    });
    const onPulled = () => setSettingsChanged(true);
    window.addEventListener(SETTINGS_PULLED_EVENT, onPulled);
    return () => {
      unsubscribe();
      clearTimeout(timer);
      window.removeEventListener(SETTINGS_PULLED_EVENT, onPulled);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2 max-w-[90vw] pointer-events-none"
    >
      {settingsChanged && (
        <div className="card-solid shadow-lg rounded-full pl-4 pr-1.5 py-1 flex items-center gap-3 text-sm pointer-events-auto">
          <span className="text-main">Settings changed on another device</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="button rounded-full px-3 py-1 text-xs cursor-pointer shrink-0"
          >
            Refresh
          </button>
        </div>
      )}
      {status === "error" ? (
        <div className="card-solid shadow-lg rounded-full pl-4 pr-1.5 py-1 flex items-center gap-3 text-sm pointer-events-auto">
          <span className="text-danger">Couldn't save your goals</span>
          <button
            type="button"
            onClick={retrySaves}
            className="button rounded-full px-3 py-1 text-xs cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : status === "saving" ? (
        <span className="card-solid rounded-full px-3 py-1 text-xs text-soft">
          Saving…
        </span>
      ) : (
        justSaved && (
          <span className="card-solid rounded-full px-3 py-1 text-xs text-soft">
            Saved
          </span>
        )
      )}
    </div>
  );
}

// stands in for pages that show tasks/projects until the signed-in user's
// lists have loaded, so nothing says "no goals yet" mid-load and nothing can
// be edited (and saved over the account) after a failed load
export function LoadGate({ status, onRetry, children }) {
  if (status === "ready") return children;
  if (status === "error") {
    return (
      <div className="py-16 px-4 flex justify-center">
        <div className="card p-6 max-w-sm text-center" role="alert">
          <p className="text-danger font-semibold">Couldn't load your goals</p>
          <p className="text-soft text-sm mt-2">
            Nothing was changed. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="button px-4 py-1.5 rounded text-sm cursor-pointer mt-4"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
  return (
    <p role="status" className="py-16 text-center text-soft">
      Loading your goals…
    </p>
  );
}

// logged out: goals only live in this browser. one quiet line under the
// navbar, closable for good
export function GuestNote() {
  const { user, ready } = useAuth();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(GUEST_NOTE_KEY) === "1",
  );
  if (!supabase || !ready || user || dismissed || location.pathname === "/login") {
    return null;
  }
  return (
    <p className="mx-auto mt-2 px-4 flex items-center justify-center gap-2 text-sm text-soft">
      <span>
        Your goals are saved in this browser only.{" "}
        <Link to="/login" state={{ from: location }} className="underline text-main">
          Log in
        </Link>{" "}
        to save across devices.
      </span>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          localStorage.setItem(GUEST_NOTE_KEY, "1");
          setDismissed(true);
        }}
        className="px-1.5 rounded text-faint hover:text-(--text-main) cursor-pointer"
      >
        ✕
      </button>
    </p>
  );
}
