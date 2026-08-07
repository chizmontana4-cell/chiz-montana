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
  const start = Math.max(0, previewStart || 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onLoaded = () => {
      el.currentTime = start;
    };
    const onTime = () => {
      if (previewEnd && previewEnd > start && el.currentTime >= previewEnd) {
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
  }, [url, start, previewEnd]);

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
