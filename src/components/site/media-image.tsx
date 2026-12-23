import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const MEDIA_BUCKET = "media";

/**
 * Public media URLs are deterministic. Resolve them synchronously so the
 * artist profile and hero never wait on an async effect before rendering.
 */
export function useMediaUrl(path: string | null | undefined) {
  return useMemo(() => {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    return data.publicUrl || null;
  }, [path]);
}

export function MediaImage({
  path,
  alt,
  className,
  fallback,
}: {
  path: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const url = useMediaUrl(path);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!url || failedUrl === url) {
    return (
      <div className={cn("flex items-center justify-center bg-secondary/60", className)}>
        {fallback ?? <span className="text-xs uppercase tracking-widest text-muted-foreground">Chiz Montana</span>}
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailedUrl(url)} className={cn("object-cover", className)} />;
}
