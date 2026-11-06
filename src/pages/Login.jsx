import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/auth";

const fieldClass = "field px-3 py-2 text-sm w-full";
const submitClass =
  "button px-4 py-2 rounded text-sm cursor-pointer disabled:opacity-50";

export default function Login() {
  const { user, recovery, clearRecovery } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState("in"); // in | up | forgot
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // arrived via the reset link: supabase signs the user in and fires
  // PASSWORD_RECOVERY, so show the new-password form instead of redirecting
  const [recovering, setRecovering] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const inRecovery = (recovering || recovery) && !resetDone;
  const from = location.state?.from?.pathname;
  const target = from && from !== "/login" ? from : "/hub";

  if (user && !inRecovery) return <Navigate to={target} replace />;

  const switchMode = (next) => {
    setMode(next);
    setMessage("");
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    const { error } =
      mode === "up"
        ? await supabase.auth.signUp({
            email,
            password,
            // router location has no origin; use the page's
            options: { emailRedirectTo: window.location.origin },
          })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message);
    } else if (mode === "up") {
      setMessage("Check your email to confirm, then sign in.");
      setMode("in");
    }
    // sign-in success triggers onAuthStateChange → user set → redirect above
  };

  const sendReset = async (e) => {
    e.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/login",
    });
    setBusy(false);
    if (error) setError(error.message);
    else
      setMessage(
        "If that email has an account, a reset link is on its way. Open it on this device.",
      );
  };

  const setNewPassword = async (e) => {
    e.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setPassword("");
    setRecovering(false);
    clearRecovery?.();
    // user is already signed in by the reset link → redirect above
    setResetDone(true);
  };

  const errorLine = error && (
    <p role="alert" className="text-sm text-danger mt-3">
      {error}
    </p>
  );
  const messageLine = message && (
    <p role="status" className="text-sm text-soft mt-3">
      {message}
    </p>
  );

  if (inRecovery) {
    return (
      <div className="py-16 px-4">
        <div className="mx-auto max-w-sm card p-6">
          <h1 className="font-bold text-xl text-main mb-1 text-center">
            Set a new password
          </h1>
          <p className="text-sm text-soft mb-4 text-center">
            {user?.email
              ? `For ${user.email}.`
              : "Pick something you'll remember."}
          </p>
          <form onSubmit={setNewPassword} className="flex flex-col gap-3">
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
              aria-label="New password"
              className={fieldClass}
            />
            <button
              type="submit"
              disabled={busy || !supabase}
              className={submitClass}
            >
              {busy ? "Saving…" : "Save new password"}
            </button>
          </form>
          {errorLine}
        </div>
      </div>
    );
  }

  const forgot = mode === "forgot";

  return (
    <div className="py-16 px-4">
      <div className="mx-auto max-w-sm card p-6">
        <h1 className="font-bold text-xl text-main mb-4 text-center">
          {mode === "up"
            ? "Create account"
            : forgot
              ? "Reset password"
              : "Log in"}
        </h1>

        {!supabase && (
          <p className="text-sm text-soft mb-3">
            Supabase isn't configured yet. Fill in <code>.env.local</code>.
          </p>
        )}

        <form
          onSubmit={forgot ? sendReset : submit}
          className="flex flex-col gap-3"
        >
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            className={fieldClass}
          />
          {!forgot && (
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className={fieldClass}
            />
          )}
          <button
            type="submit"
            disabled={busy || !supabase}
            className={submitClass}
          >
            {forgot
              ? busy
                ? "Sending…"
                : "Send reset link"
              : mode === "up"
                ? busy
                  ? "Creating account…"
                  : "Sign up"
                : busy
                  ? "Logging in…"
                  : "Log in"}
          </button>
        </form>

        {mode === "in" && (
          <button
            type="button"
            onClick={() => switchMode("forgot")}
            className="text-sm text-soft mt-3 py-1.5 cursor-pointer hover:text-main underline"
          >
            Forgot password?
          </button>
        )}

        {errorLine}
        {messageLine}

        <button
          type="button"
          onClick={() => switchMode(mode === "in" ? "up" : "in")}
          className="block text-sm text-soft mt-4 py-1.5 cursor-pointer hover:text-main"
        >
          {mode === "up"
            ? "Already have an account? Log in"
            : forgot
              ? "Back to log in"
              : "No account? Sign up"}
        </button>
      </div>
    </div>
  );
}
