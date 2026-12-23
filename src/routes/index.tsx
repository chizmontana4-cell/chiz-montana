import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, CalendarDays, Play, Video as VideoIcon } from "lucide-react";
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
    } catch { return []; }
  }));
  const responses = await Promise.all(requests);
  const unique = new Map<string, AppleRelease>();
  for (const item of responses.flat()) {
    if (item.artistName?.trim().toLowerCase() !== "chiz montana" || !item.trackId || !item.artworkUrl100) continue;
    const key = `${item.artistName.trim().toLowerCase()}::${item.trackName.trim().toLowerCase().replace(/\\s*\\(original\\)\\s*/g, "").replace(/[^a-z0-9]+/g, " ").trim()}`;
    const existing = unique.get(key);
    if (!existing || (item.artworkUrl100.match(/(\\d+)x\\d+/)?.[1] ?? "0") > (existing.artworkUrl100.match(/(\\d+)x\\d+/)?.[1] ?? "0")) unique.set(key, item);
  }
  return [...unique.values()].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
}
function artwork600(url: string) { return url.replace(/\\d+x\\d+bb\\./, "600x600bb."); }
function getReleaseLinks(title: string, tracks: Awaited<ReturnType<typeof fetchTracks>>) {
  return tracks.find((track) => track.title.trim().toLowerCase() === title.trim().toLowerCase())?.streaming_links ?? {};
}

const TITLE = "Chiz Montana — Official Artist Site";
const DESC = "Official home of Chiz Montana. Stream the latest Amapiano, Hip-Hop and Drill releases, watch new videos, and catch upcoming shows.";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESC },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESC },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: TITLE }, { name: "twitter:description", content: DESC },
  ] }),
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
  const featuredRelease = catalogue[0] ?? null;

  return (
    <SiteShell>
      <section className="relative isolate min-h-[88svh] overflow-hidden border-b border-border/60">
        {heroUrl && <img src={heroUrl} alt="Chiz Montana homepage banner" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_42%,rgba(208,165,74,0.10),transparent_42%),linear-gradient(90deg,rgba(8,8,8,0.84)_0%,rgba(8,8,8,0.62)_52%,rgba(8,8,8,0.38)_100%)]" />
        <div className="mx-auto grid min-h-[88svh] max-w-7xl items-center gap-10 px-5 pb-16 pt-32 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-28">
          <div className="relative z-10 max-w-2xl">
            <div className="animate-fade flex items-center gap-4">
              {profileUrl && <img src={profileUrl} alt="Chiz Montana artist profile" className="h-24 w-24 shrink-0 rounded-full border-2 border-primary object-cover shadow-[0_0_35px_rgba(208,165,74,0.28)] sm:h-28 sm:w-28" />}
              <p className="inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.36em] text-primary">
                <span className="h-px w-8 bg-primary" /> {settings?.tagline || "South African recording artist"}
              </p>
            </div>
            <h1 className="animate-rise display mt-7 text-[clamp(4.1rem,13vw,9.5rem)] leading-[0.78] tracking-[-0.035em]">
              <span className="block text-gold">CHIZ</span>
              <span className="mt-3 block text-foreground">MONTANA</span>
            </h1>
            <p className="mt-8 max-w-lg text-sm leading-7 text-white/65 sm:text-base">
              Amapiano. Hip-Hop. Drill. Stories, sound and energy from the Eastern Cape to everywhere.
            </p>
            {latest && <p className="mt-5 text-xs uppercase tracking-[0.14em] text-white/50">Featured in the studio <span className="px-2 text-primary">/</span><span className="text-white/85">{latest.title}</span></p>}
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/music" className="inline-flex min-h-12 items-center gap-3 rounded-full bg-primary px-7 text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(210,170,75,0.2)]"><Play className="h-4 w-4 fill-current" /> Explore music</Link>
              <Link to="/videos" className="inline-flex min-h-12 items-center gap-3 rounded-full border border-white/20 bg-white/[0.04] px-7 text-[10px] font-bold uppercase tracking-[0.2em] text-white transition hover:border-primary/60"><VideoIcon className="h-4 w-4" /> Watch visuals</Link>
            </div>
            <div className="mt-8 text-[9px] uppercase tracking-[0.22em] text-white/30"><GhostTrigger /></div>
          </div>

          <div className="relative mx-auto w-full max-w-[510px] lg:ml-auto">
            {featuredRelease ? (
              <Reveal>
                <div className="relative">
                  <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-3xl" />
                  <article className="relative overflow-hidden rounded-[1.6rem] border border-white/15 bg-[#111]/90 p-3 shadow-2xl backdrop-blur">
                    <div className="relative overflow-hidden rounded-[1.1rem]">
                      <img src={artwork600(featuredRelease.artworkUrl100)} alt={`${featuredRelease.trackName} cover artwork`} className="aspect-square w-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-5 pt-20">
                        <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-primary">Latest release · {new Date(featuredRelease.releaseDate).getFullYear()}</p>
                        <h2 className="display mt-2 text-3xl text-white sm:text-4xl">{featuredRelease.trackName}</h2>
                      </div>
                    </div>
                    <div className="p-3 sm:p-4">
                      <AudioPlayer path={null} src={featuredRelease.previewUrl} title={featuredRelease.trackName} subtitle="Preview · plays on this site" />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <StreamingLinks searchTerm={`${featuredRelease.trackName} Chiz Montana`} links={{ ...getReleaseLinks(featuredRelease.trackName, tracks), ...(featuredRelease.trackViewUrl ? { apple_music: featuredRelease.trackViewUrl } : {}) }} />
                        <Link to="/music" className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.18em] text-primary">All releases <ArrowUpRight className="h-3 w-3" /></Link>
                      </div>
                    </div>
                  </article>
                  <div className="absolute -bottom-5 -left-5 hidden rounded-xl border border-primary/20 bg-[#14120d] px-5 py-4 shadow-xl sm:block">
                    <p className="text-[8px] font-bold uppercase tracking-[0.25em] text-primary">The sound</p>
                    <p className="display mt-1 text-xl text-white">CHIZ MONTANA</p>
                  </div>
                </div>
              </Reveal>
            ) : profileUrl ? (
              <div className="overflow-hidden rounded-[1.6rem] border border-white/15 shadow-2xl"><img src={profileUrl} alt="Chiz Montana" className="aspect-[4/5] w-full object-cover" /></div>
            ) : (
              <div className="hero-art-placeholder flex aspect-[4/5] items-end rounded-[1.6rem] border border-primary/20 p-8"><p className="display text-5xl text-gold">THE<br/>SOUND<br/>OF CHIZ.</p></div>
            )}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      </section>

      {catalogue.length > 0 && (
        <Section>
          <Reveal>
            <div className="mb-8 flex items-end justify-between gap-4">
              <div><p className="section-kicker">Discography</p><h2 className="display mt-2 text-3xl sm:text-4xl">Latest releases</h2></div>
              <Link to="/music" className="inline-flex items-center gap-2 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-primary">Full catalogue <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catalogue.slice(0, 3).map((release, index) => (
              <Reveal key={release.trackId} delay={index * 70}>
                <article className="release-tile group">
                  <img src={artwork600(release.artworkUrl100)} alt={`${release.trackName} cover artwork`} className="aspect-square w-full object-cover transition duration-700 group-hover:scale-[1.035]" loading="lazy" />
                  <div className="p-5">
                    <p className="section-kicker">{new Date(release.releaseDate).getFullYear()} · {release.primaryGenreName || "Single"}</p>
                    <h3 className="display mt-2 text-2xl leading-tight">{release.trackName}</h3>
                    <AudioPlayer className="mt-4" path={null} src={release.previewUrl} title={release.trackName} subtitle="Preview · plays here" />
                    <div className="mt-3"><StreamingLinks searchTerm={`${release.trackName} Chiz Montana`} links={{ ...getReleaseLinks(release.trackName, tracks), ...(release.trackViewUrl ? { apple_music: release.trackViewUrl } : {}) }} /></div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Section>
      )}

      <Section className="pt-2">
        <Reveal><div className="mb-8 flex items-end justify-between gap-4"><div><p className="section-kicker">On screen</p><SectionHeading eyebrow="Music videos & moments" title="Watch the visuals" /></div><Link to="/videos" className="mb-2 inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-primary">All videos <ArrowRight className="h-3.5 w-3.5" /></Link></div></Reveal>
        {featuredVideo ? (
          <Reveal><Link to="/videos" className="group grid overflow-hidden rounded-2xl border border-white/10 bg-[#111] md:grid-cols-[1.45fr_0.55fr]">
            <MediaImage path={featuredVideo.thumbnail_url} alt={featuredVideo.title} className="aspect-video h-full w-full object-cover transition duration-700 group-hover:scale-[1.02]" />
            <div className="flex items-center justify-between gap-4 p-6 sm:p-8"><div><p className="section-kicker">Featured visual</p><h3 className="display mt-3 text-2xl sm:text-3xl">{featuredVideo.title}</h3><p className="mt-3 text-xs text-white/45">Watch the latest from Chiz Montana</p></div><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-black"><Play className="ml-0.5 h-4 w-4 fill-current" /></span></div>
          </Link></Reveal>
        ) : <EmptyState title="No videos published yet" hint="Music videos and live footage land here." />}
      </Section>

      {nextEvent && <Section className="pt-0"><Reveal><div className="event-strip"><div className="min-w-0"><p className="section-kicker flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5" /> Next appearance</p><h3 className="display mt-2 text-2xl">{nextEvent.title}</h3><p className="mt-1 text-sm text-white/45">{[nextEvent.venue, nextEvent.city, nextEvent.country].filter(Boolean).join(" · ")}</p></div><Countdown date={nextEvent.starts_at} /></div></Reveal></Section>}
    </SiteShell>
  );
}
