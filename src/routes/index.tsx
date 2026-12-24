import type { CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, Video as VideoIcon, ArrowRight, CalendarDays } from "lucide-react";
import { SiteShell, useSiteSettings } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage } from "@/components/site/media-image";
import { AudioPlayer } from "@/components/site/audio-player";
import { StreamingLinks } from "@/components/site/streaming-links";
import { Countdown } from "@/components/site/countdown";
import { GhostTrigger } from "@/components/site/ghost-gate";
import { fetchTracks, fetchVideos, fetchEvents, fetchPhotos } from "@/lib/content";

type AppleRelease = { trackId: number; trackName: string; artistName: string; collectionName: string; artworkUrl100: string; releaseDate: string; trackViewUrl?: string; previewUrl?: string; primaryGenreName?: string; };

async function fetchAppleReleases(): Promise<AppleRelease[]> {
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
    const key = `${item.artistName.trim().toLowerCase()}::${item.trackName.trim().toLowerCase().replace(/\s*\(original\)\s*/g, "").replace(/[^a-z0-9]+/g, " ").trim()}`;
    const existing = unique.get(key);
    if (!existing || (item.artworkUrl100.match(/(\d+)x\d+/)?.[1] ?? "0") > (existing.artworkUrl100.match(/(\d+)x\d+/)?.[1] ?? "0")) unique.set(key, item);
  }
  return [...unique.values()].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
}

function artwork600(url: string) {
  return url.replace(/\d+x\d+bb\./, "600x600bb.");
}

function getReleaseLinks(title: string, tracks: Awaited<ReturnType<typeof fetchTracks>>) {
  return tracks.find((track) => track.title.trim().toLowerCase() === title.trim().toLowerCase())?.streaming_links ?? {};
}

const TITLE = "Chiz Montana — Official Artist Site";
const DESC = "Official home of Chiz Montana. Stream the latest Amapiano, Hip-Hop and Drill releases, watch new videos, and catch upcoming shows.";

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
  const studioDesign = (settings?.socials as any)?.studio_design ?? {};
  const heroHeight = Number(studioDesign.heroHeight ?? 92);
  const heroOverlay = Number(studioDesign.heroOverlay ?? 72);
  const heroAlign = studioDesign.heroAlign === "center" ? "center" : "left";
  const headingScale = Number(studioDesign.headingScale ?? 100);
  const visualEffects = (settings?.socials as any)?.visual_effects ?? {};
  const smokeOpacity = Math.min(1, Math.max(0, Number(visualEffects.smokeOpacity ?? 0.72)));
  const smokeBlur = Math.min(80, Math.max(8, Number(visualEffects.smokeBlur ?? 42)));
  const { data: tracks = [] } = useQuery({ queryKey: ["tracks"], queryFn: fetchTracks });
  const { data: catalogue = [] } = useQuery({ queryKey: ["apple-music-catalogue", "chiz-montana"], queryFn: fetchAppleReleases, staleTime: 1000 * 60 * 60 * 6, refetchInterval: 1000 * 60 * 60 * 6, retry: 1 });
  const { data: videos = [] } = useQuery({ queryKey: ["videos"], queryFn: fetchVideos });
  const { data: photos = [] } = useQuery({ queryKey: ["photos"], queryFn: fetchPhotos });
  const { data: events = [] } = useQuery({ queryKey: ["events"], queryFn: fetchEvents });

  const latest = tracks.find((t) => t.is_featured) ?? tracks[0] ?? null;
  const featuredVideo = videos.find((v) => v.is_featured) ?? videos[0] ?? null;
  const nextEvent = events.find((e) => new Date(e.starts_at).getTime() > Date.now()) ?? null;

  return (
    <SiteShell>
      {/* ORIGINAL FULL-WIDTH HERO LAYOUT — visual effects only */}
      <section className="hero-bg relative flex items-center overflow-hidden" style={{ minHeight: `var(--studio-hero-height, ${heroHeight}svh)` } as CSSProperties}>
        <MediaImage path={settings?.hero_image_url} alt="Chiz Montana homepage banner" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-85" />
        <div aria-hidden="true" className="hero-smoke-layer pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: "var(--studio-smoke-opacity, " + smokeOpacity + ")", filter: "blur(var(--studio-smoke-blur, " + Math.max(0, smokeBlur - 42) + "px))" } as CSSProperties}>
          <span className="hero-smoke hero-smoke-one" />
          <span className="hero-smoke hero-smoke-two" />
          <span className="hero-smoke hero-smoke-three" />
        </div>
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,.10), rgba(0,0,0,var(--studio-hero-overlay, " + heroOverlay / 100 + ")), rgba(0,0,0,.92))" }} />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col px-4 pt-28 pb-16 sm:px-6" style={{ textAlign: "var(--studio-hero-align, " + heroAlign + ")" as CSSProperties["textAlign"], alignItems: "var(--studio-hero-items, " + (heroAlign === "center" ? "center" : "flex-start") + ")" as CSSProperties["alignItems"], maxWidth: "var(--studio-content-width, 1152px)" }}>
          <div className="hero-profile-frame mb-7" style={{ marginInline: heroAlign === "center" ? "auto" : undefined }}><MediaImage path={settings?.profile_image_url} alt="Chiz Montana artist profile" className="h-32 w-32 rounded-full border-2 border-primary/80 object-cover sm:h-40 sm:w-40" /></div>
          <p className="animate-fade text-[11px] font-semibold uppercase tracking-[0.45em] text-primary">
            {settings?.tagline || "Amapiano · Hip-Hop · Drill"}
          </p>
          <h1 className="animate-rise display mt-5 leading-[0.85] tracking-tight" style={{ fontSize: "clamp(3rem, var(--studio-heading-vw, " + 16 * headingScale / 100 + "vw), 9rem)" }}>
            <span className="text-gold">CHIZ</span>
            <br />
            <span className="text-foreground text-glow">MONTANA</span>
          </h1>
          {latest && (
            <p className="mt-6 max-w-xl text-sm text-muted-foreground sm:text-base">
              Latest release — <span className="font-semibold text-foreground">{latest.title}</span>
              {latest.release_date ? ` · ${new Date(latest.release_date).getFullYear()}` : ""}
            </p>
          )}
          <div className="mt-8 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
            <Link to="/music" className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:scale-[1.03]">
              <Play className="h-4 w-4" /> Listen Now
            </Link>
            <Link to="/videos" className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-foreground transition-colors hover:border-primary hover:text-primary">
              <VideoIcon className="h-4 w-4" /> Watch Video
            </Link>
          </div>
          <div className="mt-12 opacity-60"><GhostTrigger /></div>
        </div>
      </section>

      {/* AUTOMATIC RELEASES — ALL MATCHING ARTIST RELEASES */}
      <Section>
        <Reveal>
          <div className="mb-7 flex items-end justify-between gap-4">
            <div><SectionHeading eyebrow="Latest Releases" title="The newest from the studio" /></div>
            <Link to="/music" className="shrink-0 text-xs font-bold uppercase tracking-[0.15em] text-primary">All Music <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link>
          </div>
        </Reveal>
        {catalogue.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalogue.map((release, index) => (
              <Reveal key={release.trackId} delay={Math.min(index * 45, 270)}>
                <article className="surface overflow-hidden rounded-2xl">
                  <img src={artwork600(release.artworkUrl100)} alt={`${release.trackName} cover artwork`} className="aspect-square w-full object-cover" loading={index === 0 ? "eager" : "lazy"} />
                  <div className="p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">{new Date(release.releaseDate).getFullYear()} · {release.primaryGenreName || "Single"}</p>
                    <h3 className="display mt-2 text-2xl">{release.trackName}</h3>
                    <AudioPlayer className="mt-4" path={null} src={release.previewUrl} title={release.trackName} subtitle="Preview · plays here" />
                    <div className="mt-3">
                      <StreamingLinks searchTerm={`${release.trackName} Chiz Montana`} links={{ ...getReleaseLinks(release.trackName, tracks), ...(release.trackViewUrl ? { apple_music: release.trackViewUrl } : {}) }} />
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        ) : latest ? (
          <Reveal>
            <div className="surface grid gap-6 rounded-2xl p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:p-7">
              <MediaImage path={latest.cover_url} alt={latest.title} className="aspect-square w-full rounded-xl" />
              <div className="min-w-0">
                <h3 className="display text-2xl sm:text-3xl">{latest.title}</h3>
                {latest.description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{latest.description}</p>}
                <StreamingLinks links={latest.streaming_links} />
                <AudioPlayer className="mt-5" path={latest.audio_url} title={latest.title} subtitle={latest.genre} previewStart={latest.preview_start ?? 0} previewEnd={latest.preview_end ?? null} />
              </div>
            </div>
          </Reveal>
        ) : <EmptyState title="No releases published yet" hint="New music will appear here the moment it drops." />}
      </Section>

      {/* FEATURED VIDEO */}
      <Section className="pt-0">
        <Reveal><SectionHeading eyebrow="Featured Video" title="Watch the visuals" /></Reveal>
        {featuredVideo ? (
          <Reveal>
            <Link to="/videos" className="group block overflow-hidden rounded-2xl border border-border">
              <MediaImage path={featuredVideo.thumbnail_url} alt={featuredVideo.title} className="aspect-video w-full transition-transform duration-700 group-hover:scale-105" />
              <div className="flex items-center justify-between gap-4 bg-card px-5 py-4">
                <span className="min-w-0 truncate text-sm font-semibold">{featuredVideo.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
              </div>
            </Link>
          </Reveal>
        ) : <EmptyState title="No videos published yet" hint="Music videos and live footage land here." />}
      </Section>

      {/* PUBLIC PHOTO GALLERY */}
      {photos.length > 0 && (
        <Section className="pt-0">
          <Reveal>
            <div className="mb-7 flex items-end justify-between gap-4">
              <div><SectionHeading eyebrow="Behind the scenes" title="Chiz Montana in pictures" /></div>
              <Link to="/gallery" className="shrink-0 text-xs font-bold uppercase tracking-[0.15em] text-primary">View Gallery <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.slice(0, 6).map((photo, index) => (
              <Reveal key={photo.id} delay={index * 45}>
                <Link to="/gallery" className="block overflow-hidden rounded-xl border border-border">
                  <MediaImage path={photo.image_url} alt={photo.caption || "Chiz Montana"} className="aspect-[4/5] w-full transition-transform duration-500 hover:scale-105" />
                </Link>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      {/* NEXT SHOW */}
      {nextEvent && (
        <Section className="pt-0">
          <Reveal>
            <div className="surface grid gap-5 rounded-2xl p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-primary"><CalendarDays className="h-3.5 w-3.5" /> Next Show</p>
                <h3 className="display mt-2 truncate text-2xl">{nextEvent.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{[nextEvent.venue, nextEvent.city, nextEvent.country].filter(Boolean).join(" · ")}</p>
              </div>
              <Countdown date={nextEvent.starts_at} />
            </div>
          </Reveal>
        </Section>
      )}
    </SiteShell>
  );
}
