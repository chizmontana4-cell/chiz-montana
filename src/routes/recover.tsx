import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/use-session";

export const Route = createFileRoute("/recover")({
  head: () => ({
    meta: [
      { title: "Private — CHIZ MONTANA" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Private password recovery page." },
    ],
  }),
  component: Recover,
});

function Recover() {
  const { isAdmin, loading, session } = useIsAdmin();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut({ scope: "others" });
      navigate({ to: "/studio" });
    } catch {
      setError("The recovery link expired. Request a new one.");
    } finally {
      setBusy(false);
    }
  }

  const box = "w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-sm outline-none focus:border-primary";

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card/70 p-8 text-center shadow-2xl">
        <p className="text-[11px] uppercase tracking-[0.4em] text-primary">Private Access</p>
        {loading ? (
          <p className="mt-4 text-muted-foreground">Checking link…</p>
        ) : !session || !isAdmin ? (
          <p className="mt-4 text-sm text-muted-foreground">This recovery link is invalid or has expired.</p>
        ) : (
          <form onSubmit={onSubmit}>
            <h1 className="display mt-3 text-2xl">Set New Password</h1>
            <input type="password" required minLength={8} autoComplete="new-password" placeholder="New password (min 8)" value={password} onChange={(e) => setPassword(e.target.value)} className={`mt-5 ${box}`} />
            <input type="password" required minLength={8} autoComplete="new-password" placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`mt-3 ${box}`} />
            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
            <button type="submit" disabled={busy} className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50">
              {busy ? "Saving" : "Save password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
