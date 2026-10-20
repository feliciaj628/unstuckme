import { useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/auth";

export default function Login() {
  const { user } = useAuth();
  const [mode, setMode] = useState("in"); // in | up
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (user) return <Navigate to="/hub" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setMessage("");
    const { error } =
      mode === "up"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
    } else if (mode === "up") {
      setMessage("Check your email to confirm, then sign in.");
      setMode("in");
    }
    // sign-in success triggers onAuthStateChange → user set → redirect above
  };

  return (
    <div className="py-16 px-4">
      <div className="mx-auto max-w-sm card p-6">
        <h1 className="font-bold text-xl text-main mb-4 text-center">
          {mode === "up" ? "Create account" : "Log in"}
        </h1>

        {!supabase && (
          <p className="text-sm text-soft mb-3">
            Supabase isn't configured yet — fill in <code>.env.local</code>.
          </p>
        )}

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="field px-3 py-2 text-sm w-full"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="field px-3 py-2 text-sm w-full"
          />
          <button
            type="submit"
            disabled={busy || !supabase}
            className="button px-4 py-2 rounded text-sm cursor-pointer disabled:opacity-50"
          >
            {busy ? "…" : mode === "up" ? "Sign up" : "Log in"}
          </button>
        </form>

        {message && <p className="text-sm text-soft mt-3">{message}</p>}

        <button
          type="button"
          onClick={() => setMode(mode === "up" ? "in" : "up")}
          className="text-sm text-soft mt-4 py-1.5 cursor-pointer hover:text-main"
        >
          {mode === "up"
            ? "Already have an account? Log in"
            : "No account? Sign up"}
        </button>
      </div>
    </div>
  );
}
