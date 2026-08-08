import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Save, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMediaUrl } from "@/components/site/media-image";
import { Button } from "@/components/ui/button";

export const MAX_PREVIEW_SECONDS = 50;

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

/** Lightweight waveform generated from the decoded audio (client-side only). */
function useWaveform(url: string | null) {
  const [bars, setBars] = useState<number[]>([]);
  useEffect(() => {
    let cancelled = false;
    setBars([]);
    if (!url) return;
    (async () => {
      try {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const audio = await ctx.decodeAudioData(buf);
        const raw = audio.getChannelData(0);
        const count = 140;
        const block = Math.max(1, Math.floor(raw.length / count));
        const out: number[] = [];
        for (let i = 0; i < count; i++) {
          let sum = 0;
          for (let j = 0; j < block; j += 64) sum += Math.abs(raw[i * block + j] ?? 0);
          out.push(sum / Math.max(1, block / 64));
        }
        const max = Math.max(...out, 0.0001);
        if (!cancelled) setBars(out.map((v) => v / max));
        void ctx.close();
      } catch {
        if (!cancelled) setBars([]);
      }
    })();
    return () => { cancelled = true; };
  }, [url]);
  return bars;
}

type Props = {
  table: "tracks" | "videos";
  id: string;
  path: string;
  title: string;
  initialStart: number;
  initialEnd: number | null;
  onSaved?: () => void;
  onCancel?: () => void;
};

/**
 * Preview cutter — select the public section of a privately stored song/video.
 * The public preview is capped at MAX_PREVIEW_SECONDS; the source file is never
 * modified and never becomes the public preview on its own.
 */
export function PreviewEditor({ table, id, path, title, initialStart, initialEnd, onSaved, onCancel }: Props) {
  const url = useMediaUrl(path);
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const bars = useWaveform(table === "tracks" ? url : null);

  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(Math.max(0, initialStart ?? 0));
  const [end, setEnd] = useState<number>(
    initialEnd && initialEnd > (initialStart ?? 0) ? initialEnd : (initialStart ?? 0) + 30,
  );
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drag, setDrag] = useState<"start" | "end" | null>(null);
  const isVideo = table === "videos";
  const length = Math.max(0, end - start);
  const cap = useMemo(() => Math.min(MAX_PREVIEW_SECONDS, duration || MAX_PREVIEW_SECONDS), [duration]);

  // Clamp defaults once the real duration is known.
  const onMeta = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const d = e.currentTarget.duration;
    setDuration(d);
    setStart((s) => Math.min(Math.max(0, s), Math.max(0, d - 1)));
    setEnd((v) => {
      const s = Math.min(Math.max(0, start), Math.max(0, d - 1));
      const desired = v > s ? v : s + Math.min(30, MAX_PREVIEW_SECONDS);
      return Math.min(desired, d, s + MAX_PREVIEW_SECONDS);
    });
    e.currentTarget.currentTime = start;
  };

  const setStartClamped = useCallback((v: number) => {
    const d = duration || v;
    const s = Math.min(Math.max(0, v), Math.max(0, d - 1));
    setStart(s);
    setEnd((e2) => {
      const min = s + 1;
      const max = Math.min(d, s + MAX_PREVIEW_SECONDS);
      return Math.min(Math.max(e2, min), max);
    });
  }, [duration]);

  const setEndClamped = useCallback((v: number) => {
    const d = duration || v;
    setEnd(Math.min(Math.max(v, start + 1), Math.min(d, start + MAX_PREVIEW_SECONDS)));
  }, [duration, start]);

  // Pointer dragging on the timeline (works with touch).
  useEffect(() => {
    if (!drag) return;
    function pos(clientX: number) {
      const el = trackRef.current;
      if (!el || !duration) return 0;
      const r = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      return ratio * duration;
    }
    function move(e: PointerEvent) {
      e.preventDefault();
      const t = pos(e.clientX);
      if (drag === "start") setStartClamped(t);
      else setEndClamped(t);
    }
    function up() { setDrag(null); }
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag, duration, setStartClamped, setEndClamped]);

  function playSelection() {
    const el = mediaRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      setPlaying(false);
      return;
    }
    el.currentTime = start;
    void el.play();
    setPlaying(true);
  }

  function reset() {
    const el = mediaRef.current;
    if (el) { el.pause(); el.currentTime = 0; }
    setPlaying(false);
    setStart(0);
    setEnd(Math.min(30, duration || 30));
  }

  async function save() {
    if (length < 1) return toast.error("Select at least 1 second");
    if (length > MAX_PREVIEW_SECONDS + 0.01) return toast.error(`Preview cannot be longer than ${MAX_PREVIEW_SECONDS} seconds`);
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {
        preview_start: Number(start.toFixed(2)),
        preview_end: Number(end.toFixed(2)),
      };
      if (table === "tracks") patch.is_published = true;
      const { error } = await supabase.from(table).update(patch as never).eq("id", id);
      if (error) throw error;
      toast.success(`Preview saved — the public site plays ${fmt(start)}–${fmt(end)} only`);
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save preview");
    } finally {
      setSaving(false);
    }
  }

  const pct = (t: number) => (duration ? Math.min(100, Math.max(0, (t / duration) * 100)) : 0);

  const common = {
    ref: mediaRef as never,
    src: url ?? undefined,
    preload: "metadata" as const,
    onLoadedMetadata: onMeta,
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      const el = e.currentTarget;
      setCursor(el.currentTime);
      if (el.currentTime >= end) {
        el.pause();
        el.currentTime = start;
        setPlaying(false);
      }
    },
    onPause: () => setPlaying(false),
  };

  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mb-3 text-xs text-muted-foreground">
        The original file stays private. Only the section you select plays on the public website — maximum {MAX_PREVIEW_SECONDS} seconds.
      </p>

      {isVideo ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video {...common} playsInline controls className="aspect-video w-full rounded-lg bg-black" />
      ) : (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <audio {...common} className="hidden" />
      )}

      {/* Timeline with draggable handles */}
      <div className="mt-4 select-none">
        <div
          ref={trackRef}
          className="relative h-24 w-full touch-none rounded-lg bg-secondary/40 px-1"
          style={{ touchAction: "none" }}
        >
          {/* waveform / plain timeline */}
          <div className="absolute inset-0 flex items-center gap-[2px] px-1">
            {(bars.length ? bars : Array.from({ length: 140 }, () => 0.45)).map((b, i) => {
              const t = (i / (bars.length || 140)) * (duration || 1);
              const inRange = t >= start && t <= end;
              return (
                <span
                  key={i}
                  className={inRange ? "flex-1 rounded-full bg-primary" : "flex-1 rounded-full bg-muted-foreground/25"}
                  style={{ height: `${Math.max(6, b * 100)}%` }}
                />
              );
            })}
          </div>

          {/* dim outside selection */}
          <div className="pointer-events-none absolute inset-y-0 left-0 rounded-l-lg bg-background/60" style={{ width: `${pct(start)}%` }} />
          <div className="pointer-events-none absolute inset-y-0 right-0 rounded-r-lg bg-background/60" style={{ width: `${100 - pct(end)}%` }} />

          {/* playhead */}
          {playing && <div className="pointer-events-none absolute inset-y-0 w-[2px] bg-foreground/70" style={{ left: `${pct(cursor)}%` }} />}

          {/* handles */}
          {(["start", "end"] as const).map((which) => (
            <button
              key={which}
              type="button"
              aria-label={which === "start" ? "Preview start handle" : "Preview end handle"}
              onPointerDown={(e) => { e.preventDefault(); setDrag(which); }}
              className="absolute top-0 h-full w-9 -translate-x-1/2 cursor-ew-resize touch-none bg-transparent"
              style={{ left: `${pct(which === "start" ? start : end)}%`, touchAction: "none" }}
            >
              <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded bg-primary" />
              <span className="absolute left-1/2 top-1/2 h-9 w-6 -translate-x-1/2 -translate-y-1/2 rounded-md border border-primary bg-background shadow" />
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>0:00</span>
          <span className="font-semibold text-primary">
            {fmt(start)} — {fmt(end)} · {length.toFixed(1)}s selected
          </span>
          <span>{fmt(duration)}</span>
        </div>
        {length >= MAX_PREVIEW_SECONDS - 0.05 && (
          <p className="mt-1 text-[11px] text-primary">Maximum preview length reached ({MAX_PREVIEW_SECONDS}s).</p>
        )}
      </div>

      {/* Fine controls (also keyboard/mobile friendly) */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs text-muted-foreground">
          Start — {fmt(start)}
          <input
            type="range" min={0} max={Math.max(0, (duration || 0) - 1)} step={0.1} value={start}
            onChange={(e) => setStartClamped(Number(e.target.value))}
            className="mt-2 h-3 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
        </label>
        <label className="block text-xs text-muted-foreground">
          End — {fmt(end)} (max {cap.toFixed(0)}s section)
          <input
            type="range" min={0} max={duration || 0} step={0.1} value={end}
            onChange={(e) => setEndClamped(Number(e.target.value))}
            className="mt-2 h-3 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={playSelection}>
          {playing ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
          Play selection
        </Button>
        {[15, 20, 30, 40, 50].map((s) => (
          <Button key={s} type="button" size="sm" variant="ghost" onClick={() => setEndClamped(start + s)}>
            {s}s
          </Button>
        ))}
        <Button type="button" size="sm" variant="ghost" onClick={reset}>
          <RotateCcw className="mr-1 h-4 w-4" /> Reset
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          <Save className="mr-1 h-4 w-4" /> {saving ? "Saving..." : "Save preview"}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            <X className="mr-1 h-4 w-4" /> Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
