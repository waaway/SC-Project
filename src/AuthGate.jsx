import React, { useEffect, useState } from "react";

export default function AuthGate({ children, onAuthenticated }) {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me").then(async response => {
      if (!active) return;
      if (!response.ok) { setStatus("signed-out"); return; }
      const session = await response.json();
      if (active) { onAuthenticated(session); setStatus("signed-in"); }
    }).catch(() => {
      if (active) { setError("Could not connect. Try signing in again."); setStatus("signed-out"); }
    });
    return () => { active = false; };
  }, [onAuthenticated]);

  async function signIn(event) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("submitting");
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials)
      });
      if (!response.ok) throw new Error(response.status === 429 ? "Try again later." : "Could not sign in.");
      onAuthenticated(await response.json());
      setStatus("signed-in");
    } catch (err) { setError(err.message); setStatus("signed-out"); }
  }

  if (status === "signed-in") return children;
  if (status === "loading") return <main className="workspace"><p role="status">Loading workspace…</p></main>;
  return <main className="workspace">
    <form className="panel planning-form sign-in" onSubmit={signIn}>
      <h1>Sign in to SC Project</h1>
      <label>Username<input name="username" autoComplete="username" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button" disabled={status === "submitting"}>{status === "submitting" ? "Signing in…" : "Sign in"}</button>
    </form>
  </main>;
}
