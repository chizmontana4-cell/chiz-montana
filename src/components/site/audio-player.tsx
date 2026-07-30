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

export function AudioPlayer({
  path,
  title,
  subtitle,
  className,
}: {
  path: string | null | undefined;
  title: string;
  subtitle?: string | null;
  className?: string;
}) {
  const url = useMediaUrl(path);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setTime(0);
  }, [url]);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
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
        <p className="truncate text-sm font-semibold">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        <div className="mt-2 flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={duration || 0}
            value={time}
            aria-label="Seek"
            onChange={(e) => {
              const v = Number(e.target.value);
              setTime(v);
              if (ref.current) ref.current.currentTime = v;
            }}
            className="h-1 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
          />
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {fmt(time)} / {fmt(duration)}
          </span>
        </div>
      </div>
      <Volume2 className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
      {url && (
        <audio
          ref={ref}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onEnded={() => setPlaying(false)}
        />
      )}
    </div>
  );
}