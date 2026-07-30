import { useEffect, useState } from "react";
import { resolveUrl } from "@/lib/content";
import { cn } from "@/lib/utils";

export function useMediaUrl(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    resolveUrl(path).then((u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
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
  if (!url) {
    return (
      <div className={cn("flex items-center justify-center bg-secondary/60", className)}>
        {fallback ?? <span className="text-xs uppercase tracking-widest text-muted-foreground">Chiz Montana</span>}
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}