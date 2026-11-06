import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../providers/auth";
import { supabase } from "../../lib/supabase";
import { signOut } from "../../lib/session";
import Toggle from "../ui/Toggle";
import Section from "./Section";

export default function AccountSection({ open, onToggle }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  const [password, setPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  // goal reminder emails: a reminder_opt_outs row means they're off.
  // null while loading or when the lookup failed
  const [remindersOn, setRemindersOn] = useState(null);
  const [reminderError, setReminderError] = useState("");

  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    supabase
      .from("reminder_opt_outs")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setReminderError("Couldn't load your email preference.");
        else setRemindersOn(!data);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggleReminders = async () => {
    if (!supabase || !user || remindersOn === null) return;
    const next = !remindersOn;
    setRemindersOn(next);
    setReminderError("");
    const table = supabase.from("reminder_opt_outs");
    const { error } = next
      ? await table.delete().eq("user_id", user.id)
      : await table.upsert({ user_id: user.id });
    if (error) {
      setRemindersOn(!next);
      setReminderError("Couldn't save that. Try again.");
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (!supabase || pwBusy) return;
    setPwBusy(true);
    setPwMessage("");
    setPwError("");
    const { error } = await supabase.auth.updateUser({ password });
    setPwBusy(false);
    if (error) {
      setPwError(error.message);
    } else {
      setPassword("");
      setPwMessage("Password updated.");
    }
  };

  const deleteAccount = async () => {
    if (!supabase || deleting || confirmText.trim().toLowerCase() !== "delete")
      return;
    setDeleting(true);
    setDeleteError("");
    const { error } = await supabase.functions.invoke("delete-account");
    if (error) {
      // non-2xx: the function's { error } body is on the response
      let detail = "";
      try {
        detail = (await error.context?.json())?.error || "";
      } catch {
        // body wasn't json
      }
      setDeleting(false);
      setDeleteError(
        detail ||
          error.message ||
          "Couldn't delete your account. Try again later.",
      );
      return;
    }
    // the account is gone: skip uploading pending saves; signOut clears
    // local data and reloads to /
    await signOut({ flush: false });
  };

  return (
    <Section
      id="account"
      title="Account"
      desc="Your login, password, and account data."
      open={open}
      onToggle={onToggle}
    >
      {!ready ? null : !user ? (
        <p className="text-sm text-soft">
          <Link
            to="/login"
            state={{ from: location }}
            className="font-bold text-main underline"
          >
            Log in
          </Link>{" "}
          to manage your account.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="pill rounded-lg px-4 py-3">
            <p className="text-xs text-soft">Signed in as</p>
            <p className="font-bold text-sm text-main break-all">
              {user.email}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
            <div>
              <p className="font-bold text-sm text-main">
                Goal reminder emails
              </p>
              <p className="text-xs text-soft">
                Emails as a goal's deadline gets close. The unsubscribe link
                in those emails turns this off too.
              </p>
              {reminderError && (
                <p role="alert" className="text-xs text-danger mt-1">
                  {reminderError}
                </p>
              )}
            </div>
            {remindersOn !== null && (
              <Toggle
                on={remindersOn}
                onToggle={toggleReminders}
                aria-label="Goal reminder emails"
              />
            )}
          </div>

          <form onSubmit={changePassword} className="pill rounded-lg px-4 py-3">
            <label
              htmlFor="new-password"
              className="block font-bold text-sm text-main mb-2"
            >
              Change password
            </label>
            <div className="flex gap-2">
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                className="field px-3 py-1.5 text-sm flex-1 min-w-0"
              />
              <button
                type="submit"
                disabled={pwBusy || !supabase}
                className="button px-4 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50"
              >
                {pwBusy ? "Saving…" : "Update"}
              </button>
            </div>
            {pwError && (
              <p role="alert" className="text-xs text-danger mt-2">
                {pwError}
              </p>
            )}
            {pwMessage && (
              <p role="status" className="text-xs text-success mt-2">
                {pwMessage}
              </p>
            )}
          </form>

          <div className="notice-danger rounded-lg px-4 py-3">
            <p className="font-bold text-sm">Delete account</p>
            <p className="text-xs mb-2">
              Permanently deletes your account and everything synced to it:
              tasks, projects, and settings. This can't be undone.
            </p>
            <label htmlFor="delete-confirm" className="block text-xs mb-1">
              Type <strong>delete</strong> to confirm.
            </label>
            <div className="flex gap-2">
              <input
                id="delete-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && deleteAccount()}
                autoComplete="off"
                className="field px-3 py-1.5 text-sm flex-1 min-w-0"
              />
              <button
                type="button"
                onClick={deleteAccount}
                disabled={
                  deleting ||
                  !supabase ||
                  confirmText.trim().toLowerCase() !== "delete"
                }
                className="button px-4 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete account"}
              </button>
            </div>
            {deleteError && (
              <p role="alert" className="text-xs font-semibold mt-2">
                {deleteError}
              </p>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}
