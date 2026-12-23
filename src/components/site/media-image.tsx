import { useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

const MEDIA_BUCKET = "media";
// Keep public image URL construction independent from the Supabase client.
// The client may be created during SSR, where browser auth/session storage is unavailable.
const SUPABASE_URL = "https://kjglxbzujtqgdkydhjfj.supabase.co";

export function useMediaUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl || null;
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
        {fallback ?? null}
      </div>
    );
  }
  return <img src={url} alt={alt} loading="eager" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} className={cn("object-cover", className)} />;
}
