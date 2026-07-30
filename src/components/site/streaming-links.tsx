const LABELS: Record<string, string> = {
  spotify: "Spotify",
  apple_music: "Apple Music",
  youtube: "YouTube",
  youtube_music: "YouTube Music",
  audiomack: "Audiomack",
  boomplay: "Boomplay",
  soundcloud: "SoundCloud",
  deezer: "Deezer",
  tidal: "Tidal",
};

export function StreamingLinks({ links }: { links?: Record<string, string> | null }) {
  const entries = Object.entries(links ?? {}).filter(([, url]) => !!url);
  if (entries.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {entries.map(([key, url]) => (
        <a
          key={key}
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className="rounded-full border border-border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {LABELS[key] ?? key}
        </a>
      ))}
    </div>
  );
}