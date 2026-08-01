import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Disc3, Crown, Music2, Headphones, Mic2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getGhostConfig, verifyGesture, ghostUnlock, initGhost } from "@/lib/ghost.functions";
import { cn } from "@/lib/utils";

const ICONS = {
  vinyl: Disc3,
  crown: Crown,
  note: Music2,
  headphones: Headphones,
  microphone: Mic2,
} as const;

type Stage = "idle" | "gesture" | "code" | "setup";

export function GhostTrigger({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { data: config } = useQuery({
    queryKey: ["ghost-config"],
    queryFn: () => getGhostConfig(),
    staleTime: 300_000,
  });
  const checkGesture = useServerFn(verifyGesture);
  const unlock = useServerFn(ghostUnlock);
  const init = useServerFn(initGhost);

  const [stage, setStage] = useState<Stage>("idle");
  const [taps, setTaps] = useState<number[]>([]);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const Icon = ICONS[(config?.icon as keyof typeof ICONS) ?? "vinyl"] ?? Disc3;

  function startHold() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setTaps([]);
      setCode("");
      setStage(config?.initialized === false ? "setup" : "gesture");
    }, 3000);
  }
  function cancelHold() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(() => () => cancelHold(), []);

  function close() {
    setStage("idle");
    setTaps([]);
    setCode("");
  }

  async function tap(i: number) {
    const next = [...taps, i];
    setTaps(next);
    if (next.length < 4) return;
    setBusy(true);
    try {
      const res = await checkGesture({ data: { gesture: next } });
      if (res.ok) setStage("code");
      else close();
    } catch {
      close();
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await unlock({ data: { code, gesture: taps } });
      if (res.ok && res.access_token) {
        await supabase.auth.setSession({
          access_token: res.access_token,
          refresh_token: res.refresh_token!,
        });
        close();
        navigate({ to: "/studio" });
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setCode("");
        if (res.reason === "locked") close();
      }
    } catch {
      close();
    } finally {
      setBusy(false);
    }
  }

  async function submitSetup(e: React.FormEvent) {
    e.preventDefault();
    if (taps.length < 4) return;
    setBusy(true);
    try {
      const res = await init({ data: { email, code, gesture: taps } });
      if (res.ok) {
        const unlocked = await unlock({ data: { code, gesture: taps } });
        if (unlocked.ok && unlocked.access_token) {
          await supabase.auth.setSession({
            access_token: unlocked.access_token,
            refresh_token: unlocked.refresh_token!,
          });
          close();
          navigate({ to: "/studio" });
          return;
        }
      }
      close();
    } catch {
      close();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span
        aria-hidden="true"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
        className={cn("inline-flex select-none text-primary/70", className)}
        style={{ touchAction: "manipulation", WebkitTouchCallout: "none" }}
      >
        <Icon className="h-7 w-7" strokeWidth={1.25} />
      </span>

      {stage !== "idle" && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 px-6 backdrop-blur-xl"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            className={cn(
              "w-full max-w-sm rounded-2xl border border-border/60 bg-card/70 p-8 shadow-2xl backdrop-blur-2xl",
              shake && "animate-[shake_0.4s_ease]",
            )}
          >
            {stage === "gesture" && (
              <div className="text-center">
                <p className="mb-8 text-[11px] uppercase tracking-[0.4em] text-muted-foreground">
                  Private
                </p>
                <div className="mx-auto grid w-40 grid-cols-2 gap-6">
                  {[0, 1, 2, 3].map((i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={busy}
                      onClick={() => tap(i)}
                      className={cn(
                        "h-14 w-14 rounded-full border border-border/70 transition-all",
                        taps.includes(i) ? "border-primary bg-primary/20" : "hover:border-primary/60",
                      )}
                    />
                  ))}
                </div>
                <div className="mt-8 flex justify-center gap-2">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        i < taps.length ? "bg-primary" : "bg-border",
                      )}
                    />
                  ))}
                </div>
              </div>
            )}

            {stage === "code" && (
              <form onSubmit={submitCode} className="text-center">
                <p className="text-[11px] uppercase tracking-[0.4em] text-primary">Private Access</p>
                <h2 className="display mt-3 text-2xl">Enter Access Code</h2>
                <input
                  autoFocus
                  type="password"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-6 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center tracking-[0.3em] text-foreground outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={busy || !code}
                  className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
                >
                  {busy ? "Verifying" : "Continue"}
                </button>
              </form>
            )}

            {stage === "setup" && (
              <form onSubmit={submitSetup} className="text-center">
                <p className="text-[11px] uppercase tracking-[0.4em] text-primary">First Time Setup</p>
                <h2 className="display mt-3 text-2xl">Create Private Access</h2>
                <p className="mt-2 text-xs text-muted-foreground">
                  Choose your secret tap pattern (4 taps), then your access code.
                </p>
                <div className="mx-auto mt-6 grid w-40 grid-cols-2 gap-6">
                  {[0, 1, 2, 3].map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setTaps((t) => (t.length >= 4 ? [i] : [...t, i]))}
                      className={cn(
                        "h-14 w-14 rounded-full border border-border/70 transition-all",
                        taps.includes(i) ? "border-primary bg-primary/20" : "hover:border-primary/60",
                      )}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Taps: {taps.length}/4</p>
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
                  placeholder="Access code (min 8 chars)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center text-sm outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={busy || taps.length < 4}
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