import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMediaUrl } from "@/components/site/media-image";
import { Button } from "@/components/ui/button";

function fmt(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

/** Lightweight waveform generated from the decoded audio (client-side only). */
function Waveform({ url, start, end, duration }: { url: string | null; start: number; end: number; duration: number }) {
  const [bars, setBars] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!url) return;
    (async () => {
      try {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const audio = await ctx.decodeAudioData(buf);
        const raw = audio.getChannelData(0);
        const count = 120;
        const block = Math.floor(raw.length / count);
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
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!bars.length) {
    return <div className="h-20 w-full animate-pulse rounded-lg bg-secondary/60" />;
  }
  return (
    <div className="flex h-20 w-full items-center gap-[2px] rounded-lg bg-secondary/40 px-2">
      {bars.map((b, i) => {
        const t = (i / bars.length) * duration;
        const inRange = t >= start && t <= end;
        return (
          <span
            key={i}
            className={inRange ? "flex-1 rounded-full bg-primary" : "flex-1 rounded-full bg-muted-foreground/30"}
            style={{ height: `${Math.max(6, b * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

type Props = {
  table: "tracks" | "videos";
  id: string;
  path: string;
  title: string;
  initialStart: number;
  initialEnd: number | null;
  onSaved?: () => void;
};

/** Select the public preview section of a privately stored audio/video file. */
export function PreviewEditor({ table, id, path, title, initialStart, initialEnd, onSaved }: Props) {
  const url = useMediaUrl(path);
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(initialStart ?? 0);
  const [end, setEnd] = useState<number | null>(initialEnd);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const isVideo = table === "videos";
  const effEnd = useMemo(() => (end && end > start ? end : duration), [end, start, duration]);

  function play(previewOnly: boolean) {
    const el = mediaRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      setPlaying(false);
      return;
    }
    if (previewOnly) el.currentTime = start;
    void el.play();
    setPlaying(true);
  }

  async function save() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from(table)
        .update({ preview_start: start, preview_end: end && end > start ? end : null } as never)
        .eq("id", id);
      if (error) throw error;
      toast.success("Preview saved — the public site now plays this section only");
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save preview");
    } finally {
      setSaving(false);
    }
  }

  const common = {
    ref: mediaRef as never,
    src: url ?? undefined,
    preload: "metadata" as const,
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => setDuration(e.currentTarget.duration),
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      const el = e.currentTarget;
      if (end && end > start && el.currentTime >= end) {
        el.pause();
        setPlaying(false);
      }
    },
    onPause: () => setPlaying(false),
  };

  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mb-3 text-xs text-muted-foreground">
        Original file stays private. Only the selected section plays publicly.
      </p>

      {isVideo ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video {...common} playsInline className="aspect-video w-full rounded-lg bg-black" controls />
      ) : (
        <>
          <Waveform url={url} start={start} end={effEnd} duration={duration || 1} />
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio {...common} className="hidden" />
        </>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs text-muted-foreground">
          Start — {fmt(start)}
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={start}
            onChange={(e) => {
              const v = Number(e.target.value);
              setStart(Math.min(v, effEnd - 1));
              if (mediaRef.current) mediaRef.current.currentTime = v;
            }}
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
        </label>
        <label className="block text-xs text-muted-foreground">
          End — {fmt(effEnd)}
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={effEnd}
            onChange={(e) => setEnd(Math.max(Number(e.target.value), start + 1))}
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => play(true)}>
          {playing ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
          Preview section
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => play(false)}>
          Play from cursor
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          <Save className="mr-1 h-4 w-4" /> {saving ? "Saving..." : "Save preview"}
        </Button>
        <span className="text-xs text-muted-foreground">
          Length {fmt(Math.max(0, effEnd - start))}
        </span>
      </div>
    </div>
  );
}
