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

export function StreamingLinks({ links, searchTerm }: { links?: Record<string, string> | null; searchTerm?: string }) {
  const actual = Object.entries(links ?? {}).filter(([, url]) => !!url);
  const query = searchTerm ? encodeURIComponent(searchTerm) : "";
  const discovery = searchTerm ? [
    ["youtube", `https://www.youtube.com/results?search_query=${query}`],
    ["youtube_music", `https://music.youtube.com/search?q=${query}`],
    ["spotify", `https://open.spotify.com/search/${query}`],
  ] as [string, string][] : [];
  const actualKeys = new Set(actual.map(([key]) => key));
  const entries = [...actual, ...discovery.filter(([key]) => !actualKeys.has(key))];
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
          {discovery.some(([searchKey]) => searchKey === key) && !actualKeys.has(key) ? `Search ${LABELS[key] ?? key}` : LABELS[key] ?? key}
        </a>
      ))}
    </div>
  );
}