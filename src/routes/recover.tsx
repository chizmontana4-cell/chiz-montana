import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { resetAccessCode } from "@/lib/ghost.functions";
import { useIsAdmin } from "@/lib/use-session";

export const Route = createFileRoute("/recover")({
  head: () => ({
    meta: [
      { title: "Private — CHIZ MONTANA" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Private page." },
      { property: "og:title", content: "Private — CHIZ MONTANA" },
      { property: "og:description", content: "Private page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Recover,
});

function Recover() {
  const { isAdmin, loading, session } = useIsAdmin();
  const reset = useServerFn(resetAccessCode);
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (code.length < 8) return setError("Minimum 8 characters.");
    if (code !== confirm) return setError("Codes do not match.");
    setBusy(true);
    setError("");
    try {
      const res = await reset({ data: { newCode: code } });
      if (res.ok) navigate({ to: "/studio" });
      else setError("Not authorized.");
    } catch {
      setError("Link expired. Request a new one.");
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
            <h1 className="display mt-3 text-2xl">Set New Access Code</h1>
            <input type="password" autoComplete="new-password" placeholder="New code (min 8)" value={code} onChange={(e) => setCode(e.target.value)} className={`mt-5 ${box}`} />
            <input type="password" autoComplete="new-password" placeholder="Confirm code" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`mt-3 ${box}`} />
            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
            <button type="submit" disabled={busy} className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50">
              {busy ? "Saving" : "Save"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
