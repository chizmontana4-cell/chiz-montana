import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { useMediaUrl } from "@/components/site/media-image";
import { cn } from "@/lib/utils";

function fmt(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

/**
 * Public audio player. When previewStart/previewEnd are set, playback is
 * clamped to that section only — the full song stays private.
 */
export function AudioPlayer({
  path,
  title,
  subtitle,
  className,
  previewStart = 0,
  previewEnd = null,
}: {
  path: string | null | undefined;
  title: string;
  subtitle?: string | null;
  className?: string;
  previewStart?: number;
  previewEnd?: number | null;
}) {
  const url = useMediaUrl(path);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(previewStart);
  const [duration, setDuration] = useState(0);

  const MAX_PREVIEW = 50;
  const start = Math.max(0, previewStart || 0);
  // Safety: the public player never plays more than the saved preview section,
  // and never more than MAX_PREVIEW seconds of the private source file.
  const end = Math.min(
    previewEnd && previewEnd > start ? previewEnd : start + MAX_PREVIEW,
    start + MAX_PREVIEW,
    duration || Infinity,
  );
  const isPreview = true;

  useEffect(() => {
    setPlaying(false);
    setTime(start);
  }, [url, start]);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      if (el.currentTime < start || el.currentTime >= end) el.currentTime = start;
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  return (
    <div className={cn("surface flex items-center gap-4 rounded-xl p-4", className)}>
      <button
        type="button"
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? `Pause ${title}` : `Play ${title}`}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105 disabled:opacity-40"
      >
        {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {title}
          {isPreview && (
            <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[9px] uppercase tracking-widest text-muted-foreground">
              Preview
            </span>
          )}
        </p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        <div className="mt-2 flex items-center gap-2">
          <input
            type="range"
            min={start}
            max={end || 0}
            step={0.1}
            value={Math.min(Math.max(time, start), end || start)}
            aria-label="Seek"
            onChange={(e) => {
              const v = Number(e.target.value);
              setTime(v);
              if (ref.current) ref.current.currentTime = v;
            }}
            className="h-1 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {fmt(Math.max(0, time - start))} / {fmt(Math.max(0, (end || 0) - start))}
          </span>
        </div>
      </div>
      <Volume2 className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
      {url && (
        <audio
          ref={ref}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration);
            e.currentTarget.currentTime = start;
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            const stop = end;
            if (el.currentTime >= stop) {
              el.pause();
              el.currentTime = start;
              setPlaying(false);
              setTime(start);
              return;
            }
            setTime(el.currentTime);
          }}
          onEnded={() => {
            setPlaying(false);
            setTime(start);
          }}
        />
      )}
    </div>
  );
}
