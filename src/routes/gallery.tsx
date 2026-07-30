import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteShell, PageHeader } from "@/components/site/site-shell";
import { Section, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage, useMediaUrl } from "@/components/site/media-image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fetchPhotos, PHOTO_CATEGORIES, type Photo } from "@/lib/content";
import { cn } from "@/lib/utils";

const TITLE = "Gallery — Chiz Montana";
const DESC = "Professional press shots, studio sessions and live performance photography of Chiz Montana.";

export const Route = createFileRoute("/gallery")({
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
  component: GalleryPage,
});

function Lightbox({ photo, onClose }: { photo: Photo | null; onClose: () => void }) {
  const url = useMediaUrl(photo?.image_url);
  return (
    <Dialog open={!!photo} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl border-border bg-card p-3">
        <DialogTitle className="px-1 text-sm">{photo?.caption ?? "Photo"}</DialogTitle>
        {url && <img src={url} alt={photo?.caption ?? "Chiz Montana"} className="w-full rounded-lg" />}
      </DialogContent>
    </Dialog>
  );
}

function GalleryPage() {
  const { data: photos = [] } = useQuery({ queryKey: ["photos"], queryFn: fetchPhotos });
  const [category, setCategory] = useState("all");
  const [active, setActive] = useState<Photo | null>(null);
  const shown = category === "all" ? photos : photos.filter((p) => p.category === category);

  return (
    <SiteShell>
      <PageHeader eyebrow="Photography" title="Gallery" description={DESC} />
      <Section>
        <div className="mb-8 flex flex-wrap gap-2">
          {[{ value: "all", label: "All" }, ...PHOTO_CATEGORIES].map((c) => (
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
          <EmptyState title="No photos yet" hint="Press, studio and live shots will show here." />
        ) : (
          <div className="columns-2 gap-4 md:columns-3 [&>*]:mb-4">
            {shown.map((p, i) => (
              <Reveal key={p.id} delay={i * 40}>
                <button type="button" onClick={() => setActive(p)} className="block w-full overflow-hidden rounded-xl border border-border">
                  <MediaImage path={p.image_url} alt={p.caption ?? "Chiz Montana"} className="w-full transition-transform duration-500 hover:scale-105" />
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </Section>
      <Lightbox photo={active} onClose={() => setActive(null)} />
    </SiteShell>
  );
}