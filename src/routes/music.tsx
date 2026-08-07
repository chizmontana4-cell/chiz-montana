import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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

function TrackCard({ track }: { track: Track }) {
  return (
    <div className="surface rounded-2xl p-4">
      <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-4">
        <MediaImage path={track.cover_url} alt={track.title} className="aspect-square w-18 rounded-lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{track.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[track.genre, track.release_date ? new Date(track.release_date).getFullYear() : null]
              .filter(Boolean)
              .join(" · ") || "Single"}
          </p>
          <StreamingLinks links={track.streaming_links} />
          <Link
            to="/release/$id"
            params={{ id: track.id }}
            className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-primary"
          >
            Release page →
          </Link>
        </div>
      </div>
      <AudioPlayer
        className="mt-4"
        path={track.audio_url}
        title={track.title}
        subtitle={track.description}
        previewStart={track.preview_start ?? 0}
        previewEnd={track.preview_end ?? null}
      />
    </div>
  );
}

function MusicPage() {
  const { data: tracks = [] } = useQuery({ queryKey: ["tracks"], queryFn: fetchTracks });
  const { data: albums = [] } = useQuery({ queryKey: ["albums"], queryFn: fetchAlbums });

  const singles = tracks.filter((t) => !t.album_id);
  const featured = tracks.filter((t) => t.is_featured);

  return (
    <SiteShell>
      <PageHeader eyebrow="Discography" title="Music" description={DESC} />
      <Section>
        <Tabs defaultValue="singles">
          <TabsList className="mb-8">
            <TabsTrigger value="singles">Singles</TabsTrigger>
            <TabsTrigger value="albums">Albums</TabsTrigger>
            <TabsTrigger value="featured">Featured</TabsTrigger>
          </TabsList>

          <TabsContent value="singles">
            {singles.length === 0 ? (
              <EmptyState title="No singles yet" hint="Published singles appear here automatically." />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {singles.map((t, i) => (
                  <Reveal key={t.id} delay={i * 60}>
                    <TrackCard track={t} />
                  </Reveal>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="albums">
            {albums.length === 0 ? (
              <EmptyState title="No albums yet" hint="Projects and EPs will be listed here." />
            ) : (
              <div className="space-y-10">
                {albums.map((album) => (
                  <Reveal key={album.id}>
                    <div>
                      <div className="grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                        <MediaImage path={album.cover_url} alt={album.title} className="aspect-square w-full rounded-xl" />
                        <div className="min-w-0">
                          <h3 className="display text-2xl">{album.title}</h3>
                          {album.release_date && (
                            <p className="text-xs uppercase tracking-widest text-muted-foreground">
                              {new Date(album.release_date).getFullYear()}
                            </p>
                          )}
                          {album.description && (
                            <p className="mt-2 text-sm text-muted-foreground">{album.description}</p>
                          )}
                          <StreamingLinks links={album.streaming_links} />
                        </div>
                      </div>
                      <div className="mt-5 grid gap-4 md:grid-cols-2">
                        {tracks
                          .filter((t) => t.album_id === album.id)
                          .map((t) => (
                            <TrackCard key={t.id} track={t} />
                          ))}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="featured">
            {featured.length === 0 ? (
              <EmptyState title="Nothing featured right now" hint="Highlighted releases show up here." />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {featured.map((t, i) => (
                  <Reveal key={t.id} delay={i * 60}>
                    <TrackCard track={t} />
                  </Reveal>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-14">
          <SectionHeading eyebrow="Streaming" title="Everywhere you listen" description="Follow and save the catalogue on your platform of choice." />
        </div>
      </Section>
    </SiteShell>
  );
}