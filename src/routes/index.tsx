import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, Video as VideoIcon, ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { SiteShell, useSiteSettings } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage, useMediaUrl } from "@/components/site/media-image";
import { AudioPlayer } from "@/components/site/audio-player";
import { StreamingLinks } from "@/components/site/streaming-links";
import { Countdown } from "@/components/site/countdown";
import { GhostTrigger } from "@/components/site/ghost-gate";
import { fetchTracks, fetchVideos, fetchEvents } from "@/lib/content";

type AppleRelease = { trackId: number; trackName: string; artistName: string; collectionName: string; artworkUrl100: string; releaseDate: string; trackViewUrl?: string; primaryGenreName?: string; };
async function fetchAppleReleases(): Promise<AppleRelease[]> {
  // Search the artist catalogue AND each known release title separately.
  // Apple's artist-wide search can omit older releases from its first 200 results.
  const terms = ["Chiz Montana", "Mother and Preyer Chiz Montana", "Ngithi We bawo Chiz Montana"];
  const responses = await Promise.all(terms.map(async (term) => {
    const url = new URL("https://itunes.apple.com/search");
    url.searchParams.set("term", term);
    url.searchParams.set("entity", "song");
    url.searchParams.set("limit", "100");
    url.searchParams.set("country", "za");
    const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
    if (!response.ok) return [];
    const payload = (await response.json()) as { results?: AppleRelease[] };
    return payload.results ?? [];
  }));
  const seen = new Set<number>();
  return responses.flat().filter((item) => item.artistName?.trim().toLowerCase() === "chiz montana")
    .filter((item) => item.trackId && item.artworkUrl100 && !seen.has(item.trackId) && !!seen.add(item.trackId))
    .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
}
function artwork600(url: string) { return url.replace(/\\d+x\\d+bb\\./, "600x600bb."); }

const TITLE = "Chiz Montana — Official Artist Site";
const DESC =
  "Official home of Chiz Montana. Stream the latest Amapiano, Hip-Hop and Drill releases, watch new videos, and catch upcoming shows.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: settings } = useSiteSettings();
  const { data: tracks = [] } = useQuery({ queryKey: ["tracks"], queryFn: fetchTracks });
  const { data: catalogue = [] } = useQuery({ queryKey: ["apple-music-catalogue", "chiz-montana"], queryFn: fetchAppleReleases, staleTime: 1000 * 60 * 60 * 6, refetchInterval: 1000 * 60 * 60 * 6, retry: 1 });
  const { data: videos = [] } = useQuery({ queryKey: ["videos"], queryFn: fetchVideos });
  const { data: events = [] } = useQuery({ queryKey: ["events"], queryFn: fetchEvents });

  const latest = tracks.find((t) => t.is_featured) ?? tracks[0] ?? null;
  const featuredVideo = videos.find((v) => v.is_featured) ?? videos[0] ?? null;
  const nextEvent = events.find((e) => new Date(e.starts_at).getTime() > Date.now()) ?? null;
  const heroUrl = useMediaUrl(settings?.hero_image_url);
  const profileUrl = useMediaUrl(settings?.profile_image_url);

  return (
    <SiteShell>
      {/* HERO */}
      <section className="hero-bg relative flex min-h-[100svh] items-center overflow-hidden">
        {heroUrl && (
          <img
            src={heroUrl}
            alt="Chiz Montana"
            className="absolute inset-0 h-full w-full scale-105 object-cover opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        <div className="relative mx-auto w-full max-w-6xl px-4 pt-28 pb-16 sm:px-6">
          {profileUrl && (
            <img
              src={profileUrl}
              alt="Chiz Montana"
              className="mb-6 h-28 w-28 rounded-full border border-primary/40 object-cover shadow-2xl sm:h-36 sm:w-36"
            />
          )}
          <p className="animate-fade text-[11px] font-semibold uppercase tracking-[0.45em] text-primary">
            {settings?.tagline || "Amapiano · Hip-Hop · Drill"}
          </p>
          <h1 className="animate-rise display mt-5 text-[clamp(3rem,16vw,9rem)] leading-[0.85] tracking-tight">
            <span className="text-gold">CHIZ</span>
            <br />
            <span className="text-foreground text-glow">MONTANA</span>
          </h1>

          {latest && (
            <p className="mt-6 max-w-xl text-sm text-muted-foreground sm:text-base">
              Latest release —{" "}
              <span className="font-semibold text-foreground">{latest.title}</span>
              {latest.release_date ? ` · ${new Date(latest.release_date).getFullYear()}` : ""}
            </p>
          )}

          <div className="mt-8 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
            <Link
              to="/music"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:scale-[1.03]"
            >
              <Play className="h-4 w-4" /> Listen Now
            </Link>
            <Link
              to="/videos"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <VideoIcon className="h-4 w-4" /> Watch Video
            </Link>
          </div>
          <div className="mt-12 opacity-60">
            <GhostTrigger />
          </div>
        </div>
      </section>

      {/* AUTO-SYNCED MUSIC CATALOGUE */}
      {catalogue.length > 0 && (
        <Section className="pt-0">
          <Reveal>
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-primary">New music</p>
                <h2 className="display mt-2 text-3xl sm:text-4xl">Latest releases</h2>
              </div>
              <Link to="/music" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">All music <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </Reveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalogue.slice(0, 3).map((release, index) => (
              <Reveal key={release.trackId} delay={index * 70}>
                <article className="group surface overflow-hidden rounded-2xl transition-all duration-500 hover:-translate-y-1 hover:border-primary/40">
                  <a href={release.trackViewUrl || "#"} target="_blank" rel="noreferrer" className="relative block overflow-hidden bg-black">
                    <img src={artwork600(release.artworkUrl100)} alt={`${release.trackName} cover artwork`} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" loading={index === 0 ? "eager" : "lazy"} />
                    <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><Play className="ml-0.5 h-4 w-4 fill-current" /></span>
                  </a>
                  <div className="p-5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-primary">{new Date(release.releaseDate).getFullYear()} · {release.primaryGenreName || "Single"}</p>
                    <h3 className="display mt-2 text-2xl leading-tight">{release.trackName}</h3>
                    <a href={release.trackViewUrl || "#"} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Listen <ArrowUpRight className="h-3 w-3" /></a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      {/* LATEST RELEASE */}
      <Section>
        <Reveal>
          <SectionHeading eyebrow="Latest Release" title="The newest from the studio" />
        </Reveal>
        {latest ? (
          <Reveal>
            <div className="surface grid gap-6 rounded-2xl p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:p-7">
              <MediaImage
                path={latest.cover_url}
                alt={latest.title}
                className="aspect-square w-full rounded-xl"
              />
              <div className="min-w-0">
                <h3 className="display text-2xl sm:text-3xl">{latest.title}</h3>
                {latest.description && (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{latest.description}</p>
                )}
                <StreamingLinks links={latest.streaming_links} />
                <AudioPlayer
                  className="mt-5"
                  path={latest.audio_url}
                  title={latest.title}
                  subtitle={latest.genre}
                  previewStart={latest.preview_start ?? 0}
                  previewEnd={latest.preview_end ?? null}
                />
              </div>
            </div>
          </Reveal>
        ) : catalogue.length > 0 ? (
          <Reveal>
            <div className="surface grid gap-6 rounded-2xl p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:p-7">
              <img src={artwork600(catalogue[0].artworkUrl100)} alt={`${catalogue[0].trackName} cover artwork`} className="aspect-square w-full rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">Official catalogue · {new Date(catalogue[0].releaseDate).getFullYear()}</p>
                <h3 className="display mt-2 text-2xl sm:text-3xl">{catalogue[0].trackName}</h3>
                <p className="mt-2 text-sm text-muted-foreground">Latest release by Chiz Montana.</p>
                <a href={catalogue[0].trackViewUrl || "https://open.spotify.com/artist/2cnOIu9Pr4zrYBihe8El8k"} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-primary-foreground">Listen now <ArrowUpRight className="h-4 w-4" /></a>
              </div>
            </div>
          </Reveal>
        ) : (
          <EmptyState title="Catalogue loading" hint="Your published music is being checked. Refresh the page in a moment." />
        )}
      </Section>

      {/* FEATURED VIDEO */}
      <Section className="pt-0">
        <Reveal>
          <SectionHeading eyebrow="Featured Video" title="Watch the visuals" />
        </Reveal>
        {featuredVideo ? (
          <Reveal>
            <Link
              to="/videos"
              className="group block overflow-hidden rounded-2xl border border-border"
            >
              <MediaImage
                path={featuredVideo.thumbnail_url}
                alt={featuredVideo.title}
                className="aspect-video w-full transition-transform duration-700 group-hover:scale-105"
              />
              <div className="flex items-center justify-between gap-4 bg-card px-5 py-4">
                <span className="min-w-0 truncate text-sm font-semibold">{featuredVideo.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
              </div>
            </Link>
          </Reveal>
        ) : (
          <EmptyState title="No videos published yet" hint="Music videos and live footage land here." />
        )}
      </Section>

      {/* NEXT SHOW */}
      {nextEvent && (
        <Section className="pt-0">
          <Reveal>
            <div className="surface grid gap-5 rounded-2xl p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">
                  <CalendarDays className="h-3.5 w-3.5" /> Next Show
                </p>
                <h3 className="display mt-2 truncate text-2xl">{nextEvent.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[nextEvent.venue, nextEvent.city, nextEvent.country].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Countdown date={nextEvent.starts_at} />
            </div>
          </Reveal>
        </Section>
      )}
    </SiteShell>
  );
}