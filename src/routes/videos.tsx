import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Play } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/site-shell";
import { Section, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage } from "@/components/site/media-image";
import { VideoPreview } from "@/components/site/video-preview";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fetchVideos, VIDEO_CATEGORIES, type Video } from "@/lib/content";
import { cn } from "@/lib/utils";

const TITLE = "Videos — Chiz Montana";
const DESC = "Watch official music videos, live performances and behind-the-scenes footage from Chiz Montana.";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "video.other" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: VideosPage,
});

function VideoPlayerDialog({ video, onClose }: { video: Video | null; onClose: () => void }) {
  return (
    <Dialog open={!!video} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl border-border bg-card p-3">
        <DialogTitle className="px-1 text-sm">{video?.title}</DialogTitle>
        {video && /^https?:\/\//i.test(video.video_url) ? (
          <a href={video.external_url ?? video.video_url} target="_blank" rel="noreferrer noopener" className="block p-6 text-center text-sm text-primary">
            Watch full video →
          </a>
        ) : (
          video && (
            <>
              <VideoPreview
                path={video.video_url}
                previewStart={video.preview_start ?? 0}
                previewEnd={video.preview_end ?? null}
              />
              {video.external_url && (
                <a
                  href={video.external_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 block rounded-full bg-primary px-5 py-2.5 text-center text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground"
                >
                  Watch full video
                </a>
              )}
            </>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}

function VideosPage() {
  const { data: videos = [] } = useQuery({ queryKey: ["videos"], queryFn: fetchVideos });
  const [category, setCategory] = useState<string>("all");
  const [active, setActive] = useState<Video | null>(null);

  const featured = videos.find((v) => v.is_featured) ?? videos[0] ?? null;
  const shown = category === "all" ? videos : videos.filter((v) => v.category === category);

  return (
    <SiteShell>
      <PageHeader eyebrow="Visuals" title="Videos" description={DESC} />
      <Section>
        {featured && (
          <Reveal>
            <button
              type="button"
              onClick={() => setActive(featured)}
              className="group relative mb-12 block w-full overflow-hidden rounded-2xl border border-border text-left"
            >
              <MediaImage
                path={featured.thumbnail_url}
                alt={featured.title}
                className="aspect-video w-full transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 grid place-items-center bg-background/30">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Play className="ml-1 h-6 w-6" />
                </span>
              </span>
              <span className="block bg-card px-5 py-4 text-sm font-semibold">{featured.title}</span>
            </button>
          </Reveal>
        )}

        <div className="mb-8 flex flex-wrap gap-2">
          {[{ value: "all", label: "All" }, ...VIDEO_CATEGORIES].map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={cn(
                "rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors",
                category === c.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <EmptyState title="No videos in this category yet" hint="Uploads appear here instantly." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v, i) => (
              <Reveal key={v.id} delay={i * 60}>
                <button
                  type="button"
                  onClick={() => setActive(v)}
                  className="group block w-full overflow-hidden rounded-xl border border-border text-left"
                >
                  <MediaImage
                    path={v.thumbnail_url}
                    alt={v.title}
                    className="aspect-video w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="block bg-card px-4 py-3">
                    <span className="block truncate text-sm font-semibold">{v.title}</span>
                    <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
                      {VIDEO_CATEGORIES.find((c) => c.value === v.category)?.label ?? v.category}
                    </span>
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </Section>
      <VideoPlayerDialog video={active} onClose={() => setActive(null)} />
    </SiteShell>
  );
}