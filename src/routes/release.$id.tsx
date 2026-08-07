import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Share2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { SiteShell } from "@/components/site/site-shell";
import { Section } from "@/components/site/section";
import { MediaImage } from "@/components/site/media-image";
import { AudioPlayer } from "@/components/site/audio-player";
import { VideoPreview } from "@/components/site/video-preview";
import { StreamingLinks } from "@/components/site/streaming-links";
import { fetchTracks, fetchVideos } from "@/lib/content";

export const Route = createFileRoute("/release/$id")({
  head: () => ({
    meta: [
      { title: "Release — Chiz Montana" },
      { name: "description", content: "Listen to the preview, read the lyrics and credits, then stream the full release from Chiz Montana." },
      { property: "og:title", content: "Release — Chiz Montana" },
      { property: "og:description", content: "Preview, lyrics, credits and streaming links for this Chiz Montana release." },
      { property: "og:type", content: "music.song" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReleasePage,
});

function ReleasePage() {
  const { id } = Route.useParams();
  const { data: tracks = [] } = useQuery({ queryKey: ["tracks"], queryFn: fetchTracks });
  const { data: videos = [] } = useQuery({ queryKey: ["videos"], queryFn: fetchVideos });
  const track = tracks.find((t) => t.id === id);
  const video = videos.find((v) => v.title.toLowerCase() === track?.title.toLowerCase());

  if (!track) {
    return (
      <SiteShell>
        <Section>
          <p className="text-sm text-muted-foreground">This release is not available.</p>
          <Link to="/music" className="mt-4 inline-block text-sm text-primary">Back to music</Link>
        </Section>
      </SiteShell>
    );
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: track!.title, url });
        return;
      } catch { /* dismissed */ }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  }

  return (
    <SiteShell>
      <Section>
        <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <MediaImage path={track.cover_url} alt={track.title} className="aspect-square w-full rounded-2xl" />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.4em] text-primary">
              {track.genre ?? "Release"}
            </p>
            <h1 className="display mt-2 text-4xl sm:text-5xl">{track.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {track.artist_name ?? "Chiz Montana"}
              {track.release_date ? ` · ${new Date(track.release_date).toLocaleDateString()}` : ""}
            </p>
            {track.description && <p className="mt-4 text-sm text-muted-foreground">{track.description}</p>}

            <AudioPlayer
              className="mt-6"
              path={track.audio_url}
              title={track.title}
              subtitle="Preview"
              previewStart={track.preview_start ?? 0}
              previewEnd={track.preview_end ?? null}
            />

            <StreamingLinks links={track.streaming_links} />

            <div className="mt-5 flex flex-wrap gap-3">
              {track.video_url && (
                <a
                  href={track.video_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground"
                >
                  <PlayCircle className="h-4 w-4" /> Watch full video
                </a>
              )}
              <button
                type="button"
                onClick={share}
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-primary"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>
          </div>
        </div>

        {video && (
          <div className="mt-12">
            <h2 className="display text-2xl">Video preview</h2>
            <div className="mt-4 overflow-hidden rounded-2xl border border-border">
              <VideoPreview
                path={video.video_url}
                previewStart={video.preview_start ?? 0}
                previewEnd={video.preview_end ?? null}
                autoPlay={false}
              />
            </div>
          </div>
        )}

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {track.lyrics && (
            <div>
              <h2 className="display text-2xl">Lyrics</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{track.lyrics}</p>
            </div>
          )}
          {track.credits && (
            <div>
              <h2 className="display text-2xl">Credits</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{track.credits}</p>
            </div>
          )}
        </div>
      </Section>
    </SiteShell>
  );
}
