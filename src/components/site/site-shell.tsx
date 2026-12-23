import type { CSSProperties, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteNav } from "@/components/site/site-nav";
import { SiteFooter } from "@/components/site/site-footer";
import { fetchSettings } from "@/lib/content";

export function useSiteSettings() {
  return useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings, staleTime: 60_000, refetchOnMount: true, refetchOnWindowFocus: false, retry: 1 });
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { data: settings } = useSiteSettings();
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteNav />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="hero-bg border-b border-border/60 pt-28 pb-14 sm:pt-36 sm:pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="animate-fade text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">{eyebrow}</p>
        <h1 className="animate-rise display mt-4 text-4xl leading-[0.95] sm:text-6xl">{title}</h1>
        {description && (
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
        )}
      </div>
    </div>
  );
}