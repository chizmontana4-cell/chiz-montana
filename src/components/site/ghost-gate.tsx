import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Disc3, Crown, Music2, Headphones, Mic2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getGhostConfig, ghostUnlock, initGhost, requestGhostRecovery } from "@/lib/ghost.functions";
import { cn } from "@/lib/utils";

const ICONS = {
  vinyl: Disc3,
  crown: Crown,
  note: Music2,
  headphones: Headphones,
  microphone: Mic2,
} as const;

type Stage = "idle" | "login" | "setup" | "recover";

/**
 * Hidden entrance: press & hold the decorative icon for the configured duration
 * (default 3s) to open the Private Access modal. No gesture, no navigation.
 */
export function GhostTrigger({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { data: config } = useQuery({
    queryKey: ["ghost-config"],
    queryFn: () => getGhostConfig(),
    staleTime: 300_000,
  });
  const unlock = useServerFn(ghostUnlock);
  const init = useServerFn(initGhost);
  const recover = useServerFn(requestGhostRecovery);
  const [sent, setSent] = useState(false);

  const [stage, setStage] = useState<Stage>("idle");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf = useRef<number | null>(null);

  const Icon = ICONS[(config?.icon as keyof typeof ICONS) ?? "vinyl"] ?? Disc3;
  const holdMs = config?.longPressMs ?? 3000;

  function stopHold() {
    if (timer.current) clearTimeout(timer.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    timer.current = null;
    raf.current = null;
    setProgress(0);
  }

  function startHold(e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    stopHold();
    const started = Date.now();
    const tick = () => {
      setProgress(Math.min(1, (Date.now() - started) / holdMs));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    timer.current = setTimeout(() => {
      stopHold();
      setCode("");
      setError("");
      setStage(config?.initialized === false ? "setup" : "login");
    }, holdMs);
  }

  useEffect(() => () => stopHold(), []);

  useEffect(() => {
    if (stage === "idle") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);

  function close() {
    setStage("idle");
    setCode("");
    setError("");
  }

  async function openStudio(access_token: string, refresh_token: string) {
    await supabase.auth.setSession({ access_token, refresh_token });
    close();
    navigate({ to: "/studio" });
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: code,
      });
      if (signInError || !data.user) throw new Error("Sign-in failed");
      const { data: adminRole, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (roleError || !adminRole) {
        await supabase.auth.signOut();
        throw new Error("This account is not an administrator");
      }
      close();
      navigate({ to: "/studio" });
    } catch {
      setError("Email or password is incorrect, or this account is not an administrator.");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function submitRecover(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await recover({ data: { email } });
      if (res.ok) setSent(true);
      else setError(res.reason === "wait" ? "Please wait a minute before requesting another link." : "Could not send link. Try again later.");
    } catch {
      setError("Could not send link. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  async function submitSetup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await init({ data: { email, password: code } });
      if (res.ok) {
        const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password: code });
        if (!signInError && signedIn.user) {
          const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", signedIn.user.id).eq("role", "admin").maybeSingle();
          if (role) { close(); navigate({ to: "/studio" }); return; }
          await supabase.auth.signOut();
        }
      }
      setError("Could not complete setup.");
    } catch {
      setError("Could not complete setup.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span
        aria-hidden="true"
        role="presentation"
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={cn("relative inline-flex select-none text-primary/70", className)}
        style={{ touchAction: "none", WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
      >
        <Icon
          className="h-7 w-7 transition-opacity"
          strokeWidth={1.25}
          style={{ opacity: 0.7 + progress * 0.3 }}
        />
      </span>

      {stage !== "idle" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 px-6 backdrop-blur-xl">
          <div className="relative w-full max-w-sm rounded-2xl border border-border/60 bg-card/70 p-8 shadow-2xl backdrop-blur-2xl">
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            {stage === "login" && (
              <form onSubmit={submitCode} className="text-center">
                <p className="text-[11px] uppercase tracking-[0.4em] text-primary">Private Access</p>
                <h2 className="display mt-3 text-2xl">Admin Login</h2>
                <input
                  autoFocus
                  type="email"
                  autoComplete="username"
                  placeholder="Admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-6 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-foreground outline-none focus:border-primary"
                />
                {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-foreground outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={busy || !email || !code}
                  className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
                >
                  {busy ? "Signing in" : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => { setStage("recover"); setSent(false); setError(""); }}
                  className="mt-4 text-[11px] uppercase tracking-[0.25em] text-muted-foreground hover:text-primary"
                >
                  Forgot code?
                </button>
              </form>
            )}

            {stage === "recover" && (
              <form onSubmit={submitRecover} className="text-center">
                <p className="text-[11px] uppercase tracking-[0.4em] text-primary">Recovery</p>
                <h2 className="display mt-3 text-2xl">Reset Access Code</h2>
                {sent ? (
                  <p className="mt-5 text-sm text-muted-foreground">
                    If that email is registered, a secure link has been sent. Open it on this device to set a new code.
                  </p>
                ) : (
                  <>
                    <input
                      type="email"
                      required
                      autoFocus
                      placeholder="Admin email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-5 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-sm outline-none focus:border-primary"
                    />
                    {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
                    <button
                      type="submit"
                      disabled={busy || !email}
                      className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
                    >
                      {busy ? "Sending" : "Send Link"}
                    </button>
                  </>
                )}
              </form>
            )}

            {stage === "setup" && (
              <form onSubmit={submitSetup} className="text-center">
                <p className="text-[11px] uppercase tracking-[0.4em] text-primary">First Time Setup</p>
                <h2 className="display mt-3 text-2xl">Create Admin Login</h2>
                <input
                  type="email"
                  required
                  placeholder="Your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-5 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-sm outline-none focus:border-primary"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Password (min 8 characters)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-sm outline-none focus:border-primary"
                />
                {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
                >
                  {busy ? "Creating" : "Create"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
