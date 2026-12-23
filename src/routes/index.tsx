import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, Video as VideoIcon, ArrowRight, CalendarDays } from "lucide-react";
import { SiteShell, useSiteSettings } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage, useMediaUrl } from "@/components/site/media-image";
import { AudioPlayer } from "@/components/site/audio-player";
import { StreamingLinks } from "@/components/site/streaming-links";
import { Countdown } from "@/components/site/countdown";
import { GhostTrigger } from "@/components/site/ghost-gate";
import { fetchTracks, fetchVideos, fetchEvents } from "@/lib/content";

type AppleRelease = { trackId: number; trackName: string; artistName: string; collectionName: string; artworkUrl100: string; releaseDate: string; trackViewUrl?: string; previewUrl?: string; primaryGenreName?: string; };
async function fetchAppleReleases(): Promise<AppleRelease[]> {
  // Search the full artist catalogue and known titles across major storefronts.
  // Apple search results vary by country, so do not limit discovery to South Africa.
  const terms = ["Chiz Montana", "Mother and Preyer", "Mother and Preyer Chiz Montana", "Ngithi We bawo Chiz Montana"];
  const countries = ["za", "us", "gb", "au"];
  const requests = terms.flatMap((term) => countries.map(async (country) => {
    const url = new URL("https://itunes.apple.com/search");
    url.searchParams.set("term", term);
    url.searchParams.set("entity", "song");
    url.searchParams.set("limit", "200");
    url.searchParams.set("country", country);
    try {
      const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
      if (!response.ok) return [];
      const payload = (await response.json()) as { results?: AppleRelease[] };
      return payload.results ?? [];
    } catch {
      return [];
    }
  }));
  const responses = await Promise.all(requests);
  const unique = new Map<string, AppleRelease>();
  for (const item of responses.flat()) {
    if (item.artistName?.trim().toLowerCase() !== "chiz montana" || !item.trackId || !item.artworkUrl100) continue;
    const key = `${item.artistName.trim().toLowerCase()}::${item.trackName.trim().toLowerCase().replace(/\\s*\\(original\\)\\s*/g, "").replace(/[^a-z0-9]+/g, " ").trim()}`;
    const existing = unique.get(key);
    // Keep the first valid result unless this one has a larger artwork URL.
    if (!existing || (item.artworkUrl100.match(/(\\d+)x\\d+/)?.[1] ?? "0") > (existing.artworkUrl100.match(/(\\d+)x\\d+/)?.[1] ?? "0")) unique.set(key, item);
  }
  return [...unique.values()].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
}function artwork600(url: string) { return url.replace(/\d+x\d+bb\./, "600x600bb."); }
function getReleaseLinks(title: string, tracks: Awaited<ReturnType<typeof fetchTracks>>) {
  const match = tracks.find((track) => track.title.trim().toLowerCase() === title.trim().toLowerCase());
  return match?.streaming_links ?? {};
}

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
            {catalogue.map((release, index) => (
              <Reveal key={release.trackId} delay={index * 70}>
                <article className="group surface overflow-hidden rounded-2xl transition-all duration-500 hover:-translate-y-1 hover:border-primary/40">
                  <div className="relative block overflow-hidden bg-black">
                    <img src={artwork600(release.artworkUrl100)} alt={`${release.trackName} cover artwork`} className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" loading={index === 0 ? "eager" : "lazy"} />
                  </div>
                  <div className="p-5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-primary">{new Date(release.releaseDate).getFullYear()} · {release.primaryGenreName || "Single"}</p>
                    <h3 className="display mt-2 text-2xl leading-tight">{release.trackName}</h3>
                    <AudioPlayer className="mt-4" path={null} src={release.previewUrl} title={release.trackName} subtitle="15-second preview · plays here" />
                    <StreamingLinks searchTerm={`${release.trackName} Chiz Montana`} links={{ ...getReleaseLinks(release.trackName, tracks), ...(release.trackViewUrl ? { apple_music: release.trackViewUrl } : {}) }} />
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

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