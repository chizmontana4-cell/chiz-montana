import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Disc3, Headphones, Play } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage } from "@/components/site/media-image";
import { AudioPlayer } from "@/components/site/audio-player";
import { StreamingLinks } from "@/components/site/streaming-links";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchAlbums, fetchTracks, type Track } from "@/lib/content";

const TITLE = "Music — Chiz Montana";
const DESC = "Stream singles, albums and featured releases from Chiz Montana across Amapiano, Hip-Hop and Drill.";

const RELEASES = [
  { title: "Ngithi We bawo (New)", date: "2026-12-19", label: "Single", mark: "NGITHI\nWE BAWO", tone: "from-amber-200/30 via-yellow-950 to-black" },
  { title: "Mother and Preyer (Original)", date: "2026-09-27", label: "Single", mark: "MOTHER\nAND PREYER", tone: "from-stone-300/20 via-neutral-900 to-black" },
];
const SPOTIFY_ARTIST_URL = "https://open.spotify.com/artist/2cnOIu9Pr4zrYBihe8El8k";

export const Route = createFileRoute("/music")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "music.musician" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: MusicPage,
});

function TrackCard({ track, index }: { track: Track; index: number }) {
  return (
    <Reveal delay={Math.min(index * 55, 275)}>
      <article className="group surface h-full overflow-hidden rounded-2xl transition-all duration-500 hover:-translate-y-1 hover:border-primary/40">
        <Link to="/release/$id" params={{ id: track.id }} className="relative block overflow-hidden">
          <MediaImage
            path={track.cover_url}
            alt={track.title}
            className="aspect-square w-full transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform group-hover:scale-110">
            <Play className="ml-0.5 h-4 w-4" />
          </span>
        </Link>
        <div className="p-4 sm:p-5">
          <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-primary">
            {track.genre || "New music"}
            {track.release_date ? ` · ${new Date(track.release_date).getFullYear()}` : ""}
          </p>
          <h3 className="display mt-2 truncate text-xl">{track.title}</h3>
          {track.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{track.description}</p>}
          <AudioPlayer
            className="mt-4"
            path={track.audio_url}
            title={track.title}
            subtitle="15-second preview"
            previewStart={track.preview_start ?? 0}
            previewEnd={track.preview_end ?? null}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <StreamingLinks links={track.streaming_links} />
            <Link
              to="/release/$id"
              params={{ id: track.id }}
              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary"
            >
              Details <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

function MusicPage() {
  const { data: tracks = [] } = useQuery({ queryKey: ["tracks"], queryFn: fetchTracks });
  const { data: albums = [] } = useQuery({ queryKey: ["albums"], queryFn: fetchAlbums });
  const singles = tracks.filter((t) => !t.album_id);
  const featured = tracks.find((t) => t.is_featured) ?? tracks[0] ?? null;
  const featuredTracks = tracks.filter((t) => t.is_featured);

  return (
    <SiteShell>
      <PageHeader eyebrow="The sound of Chiz Montana" title="Music" description="Press play. Feel every story. Stream the music wherever you listen." />

      {featured && (
        <Section className="pt-2">
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[1.75rem] border border-primary/25 bg-card shadow-2xl">
              <div className="absolute inset-0 -z-10 opacity-20 blur-3xl">
                <MediaImage path={featured.cover_url} alt="" className="h-full w-full scale-125 object-cover" />
              </div>
              <div className="grid gap-0 sm:grid-cols-[minmax(240px,0.9fr)_1.1fr]">
                <div className="relative p-4 sm:p-7">
                  <MediaImage path={featured.cover_url} alt={featured.title} className="aspect-square w-full rounded-2xl shadow-2xl ring-1 ring-white/10" />
                  <span className="absolute left-7 top-7 rounded-full border border-primary/50 bg-background/85 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.25em] text-primary backdrop-blur">
                    Featured release
                  </span>
                </div>
                <div className="flex min-w-0 flex-col justify-center p-6 pt-2 sm:p-9">
                  <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-primary">
                    <Disc3 className="h-4 w-4" /> Out now
                  </p>
                  <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">{featured.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {featured.description || "Listen to the latest release from Chiz Montana."}
                  </p>
                  <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {[featured.genre, featured.release_date ? new Date(featured.release_date).getFullYear() : null].filter(Boolean).join(" · ")}
                  </p>
                  <AudioPlayer
                    className="mt-6 border border-primary/20 bg-background/75"
                    path={featured.audio_url}
                    title={featured.title}
                    subtitle="15-second preview"
                    previewStart={featured.preview_start ?? 0}
                    previewEnd={featured.preview_end ?? null}
                  />
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <StreamingLinks links={featured.streaming_links} />
                    <Link to="/release/$id" params={{ id: featured.id }} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-primary-foreground transition-transform hover:scale-105">
                      Release details <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </Section>
      )}

      <Section className="pt-2">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] border border-primary/25 bg-card shadow-2xl">
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_10%,rgba(232,190,83,0.22),transparent_48%),linear-gradient(135deg,rgba(255,255,255,0.035),transparent_55%)]" />
            <div className="grid gap-0 sm:grid-cols-[1fr_1fr]">
              <div className="p-5 sm:p-8">
                <div className="relative flex aspect-square max-h-[420px] items-end overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-amber-200/25 via-yellow-950 to-black p-6 shadow-2xl sm:p-8">
                  <div className="absolute -right-10 -top-12 h-64 w-64 rounded-full border border-primary/20" />
                  <div className="absolute -right-2 top-0 h-48 w-48 rounded-full border border-primary/20" />
                  <div className="absolute left-6 top-6 text-[10px] font-bold uppercase tracking-[0.5em] text-primary">CHIZ MONTANA</div>
                  <div className="relative">
                    <p className="text-[9px] font-bold uppercase tracking-[0.35em] text-primary">New music</p>
                    <p className="display mt-3 text-5xl leading-[0.9] text-white sm:text-6xl">NGITHI<br />WE BAWO</p>
                    <p className="mt-4 text-[9px] uppercase tracking-[0.3em] text-white/65">OUT NOW · 2026</p>
                  </div>
                </div>
              </div>
              <div className="flex min-w-0 flex-col justify-center p-6 pt-0 sm:p-9 sm:pl-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-primary">Latest release</p>
                <h2 className="display mt-4 text-4xl leading-[0.95] sm:text-6xl">Ngithi We bawo (New)</h2>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">A new sound from Chiz Montana. Listen now and explore the music.</p>
                <p className="mt-5 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Released 19 December 2026</p>
                <a href={SPOTIFY_ARTIST_URL} target="_blank" rel="noreferrer" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:scale-[1.02] sm:w-fit">
                  <Play className="h-4 w-4 fill-current" /> Listen now <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </Section>

      <Section className="pt-0">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-primary">The catalogue</p>
            <h2 className="display mt-2 text-3xl sm:text-4xl">More music</h2>
          </div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Singles · 2026</span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {RELEASES.map((release, index) => (
            <Reveal key={release.title} delay={index * 90}>
              <a href={SPOTIFY_ARTIST_URL} target="_blank" rel="noreferrer" className="group surface flex items-center gap-4 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 sm:gap-5 sm:p-5">
                <div className={`relative grid aspect-square w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br ${release.tone} p-3 shadow-xl sm:w-36`}>
                  <span className="absolute left-3 top-3 text-[7px] font-bold tracking-[0.3em] text-primary">CHIZ MONTANA</span>
                  <span className="display whitespace-pre-line text-center text-xl leading-[0.9] text-white sm:text-2xl">{release.mark}</span>
                  <span className="absolute bottom-3 text-[7px] tracking-[0.3em] text-primary">OFFICIAL RELEASE</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-primary">{release.label}</p>
                  <h3 className="display mt-2 text-xl leading-tight sm:text-2xl">{release.title}</h3>
                  <p className="mt-2 text-[10px] text-muted-foreground">{new Date(release.date + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Listen <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" /></span>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section>
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Explore the catalogue</p>
            <h2 className="display mt-2 text-3xl sm:text-4xl">All releases</h2>
          </div>
          <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            <Headphones className="h-4 w-4 text-primary" /> {tracks.length} {tracks.length === 1 ? "release" : "releases"}
          </span>
        </div>
        <Tabs defaultValue="singles">
          <TabsList className="mb-7">
            <TabsTrigger value="singles">Singles</TabsTrigger>
            <TabsTrigger value="albums">Albums</TabsTrigger>
            <TabsTrigger value="featured">Featured</TabsTrigger>
          </TabsList>

          <TabsContent value="singles">
            {singles.length === 0 ? (
              <EmptyState title="More music coming soon" hint="Published singles will appear here." />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {singles.map((track, i) => <TrackCard key={track.id} track={track} index={i} />)}
              </div>
            )}
          </TabsContent>

          <TabsContent value="albums">
            {albums.length === 0 ? (
              <EmptyState title="Albums are on the way" hint="EPs and full projects will appear here." />
            ) : (
              <div className="space-y-10">
                {albums.map((album) => (
                  <Reveal key={album.id}>
                    <div className="surface rounded-2xl p-4 sm:p-6">
                      <div className="grid gap-5 sm:grid-cols-[190px_minmax(0,1fr)]">
                        <MediaImage path={album.cover_url} alt={album.title} className="aspect-square w-full rounded-xl" />
                        <div className="flex min-w-0 flex-col justify-center">
                          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary">Album / EP</p>
                          <h3 className="display mt-2 text-3xl">{album.title}</h3>
                          {album.release_date && <p className="mt-1 text-xs text-muted-foreground">{new Date(album.release_date).getFullYear()}</p>}
                          {album.description && <p className="mt-3 text-sm text-muted-foreground">{album.description}</p>}
                          <StreamingLinks links={album.streaming_links} />
                        </div>
                      </div>
                      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {tracks.filter((track) => track.album_id === album.id).map((track, i) => <TrackCard key={track.id} track={track} index={i} />)}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="featured">
            {featuredTracks.length === 0 ? (
              <EmptyState title="More highlights soon" hint="Featured releases will be collected here." />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredTracks.map((track, i) => <TrackCard key={track.id} track={track} index={i} />)}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Section>
      <Section className="pt-0">
        <div className="surface flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary">Keep the music close</p>
            <h2 className="display mt-2 text-2xl">Follow Chiz Montana</h2>
            <p className="mt-1 text-sm text-muted-foreground">Follow Chiz Montana and listen to the music.</p>
          </div>
          <a href={SPOTIFY_ARTIST_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-primary/50 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
            Listen on Spotify <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </Section>
    </SiteShell>
  );
}