import { useEffect, useRef } from "react";
import { useMediaUrl } from "@/components/site/media-image";

/**
 * Public video player limited to the selected preview section.
 * The full file stays private in storage.
 */
export function VideoPreview({
  path,
  previewStart = 0,
  previewEnd = null,
  className,
  autoPlay = true,
}: {
  path: string | null | undefined;
  previewStart?: number;
  previewEnd?: number | null;
  className?: string;
  autoPlay?: boolean;
}) {
  const url = useMediaUrl(path);
  const ref = useRef<HTMLVideoElement>(null);
  const MAX_PREVIEW = 50;
  const start = Math.max(0, previewStart || 0);
  // Safety: never play more than the saved preview section (max 50s).
  const stop = Math.min(previewEnd && previewEnd > start ? previewEnd : start + MAX_PREVIEW, start + MAX_PREVIEW);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onLoaded = () => {
      el.currentTime = start;
    };
    const onTime = () => {
      if (el.currentTime >= stop || el.currentTime < start - 0.5) {
        el.pause();
        el.currentTime = start;
      }
    };
    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("timeupdate", onTime);
    return () => {
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("timeupdate", onTime);
    };
  }, [url, start, stop]);

  if (!url) return <div className={className ?? "aspect-video w-full animate-pulse rounded-lg bg-secondary"} />;
  return (
    <video
      ref={ref}
      src={url}
      controls
      autoPlay={autoPlay}
      playsInline
      controlsList="nodownload"
      className={className ?? "aspect-video w-full rounded-lg bg-black"}
    />
  );
}
