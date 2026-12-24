import type { CSSProperties, ReactNode } from "react";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteNav } from "@/components/site/site-nav";
import { SiteFooter } from "@/components/site/site-footer";
import { fetchSettings } from "@/lib/content";

export function useSiteSettings() {
  return useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings, staleTime: 60_000, refetchOnMount: true, refetchOnWindowFocus: false, retry: 1 });
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { data: settings } = useSiteSettings();
  const design = (settings?.socials as any)?.studio_design ?? {};
  const accent = typeof design.accent === "string" ? design.accent : "#d4af62";
  const surface = typeof design.surface === "string" ? design.surface : "#090909";
  const radius = Math.min(36, Math.max(0, Number(design.cardRadius ?? 18)));
  const sectionSpace = Math.min(140, Math.max(48, Number(design.sectionSpacing ?? 88)));
  useEffect(() => {
    const receivePreview = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type !== "CM_STUDIO_PREVIEW" || !event.data.design) return;
      const d = event.data.design;
      const root = document.querySelector<HTMLElement>("#root");
      const shell = document.querySelector<HTMLElement>("[data-site-shell]");
      if (!root || !shell) return;
      const vars: Record<string, string> = {
        "--primary": String(d.accent ?? accent), "--accent": String(d.accent ?? accent),
        "--background": String(d.surface ?? surface), "--card": String(d.surface ?? surface),
        "--radius": `${Math.min(40, Math.max(0, Number(d.cardRadius ?? radius)))}px`,
        "--studio-section-space": `${Math.min(150, Math.max(40, Number(d.sectionSpacing ?? sectionSpace)))}px`,
        "--studio-hero-height": `${Math.min(125, Math.max(55, Number(d.heroHeight ?? 92)))}svh`,
        "--studio-hero-align": d.heroAlign === "center" ? "center" : "left",
        "--studio-hero-items": d.heroAlign === "center" ? "center" : "flex-start",
        "--studio-heading-vw": `${16 * Math.min(135, Math.max(75, Number(d.headingScale ?? 100))) / 100}vw`,
        "--studio-hero-overlay": String(Math.min(95, Math.max(0, Number(d.heroOverlay ?? 68))) / 100),
        "--studio-heading-scale": String(Math.min(135, Math.max(75, Number(d.headingScale ?? 100))) / 100),
        "--studio-smoke-opacity": String(Math.min(1, Math.max(0, Number(d.smokeOpacity ?? .72)))),
        "--studio-smoke-blur": `${Math.max(0, Math.min(80, Math.max(8, Number(d.smokeBlur ?? 42))) - 42)}px`,
        "--studio-content-width": `${Math.min(1440, Math.max(900, Number(d.contentWidth ?? 1152)))}px`,
        "--studio-button-radius": `${Math.min(999, Math.max(0, Number(d.buttonRadius ?? 999)))}px`,
        "--studio-font-style": d.fontStyle === "editorial" ? "Georgia, serif" : d.fontStyle === "classic" ? "Arial, sans-serif" : "inherit",
      };
      Object.entries(vars).forEach(([key, value]) => shell.style.setProperty(key, value));
      root.dataset.studioPreview = "true";
    };
    window.addEventListener("message", receivePreview);
    return () => window.removeEventListener("message", receivePreview);
  }, [accent, surface, radius, sectionSpace]);
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground" data-site-shell="true" style={{ "--primary": accent, "--accent": accent, "--background": surface, "--card": surface, "--radius": `${radius}px`, "--studio-section-space": `${sectionSpace}px`, "--studio-hero-height": `${Number(design.heroHeight ?? 92)}svh`, "--studio-hero-overlay": String(Number(design.heroOverlay ?? 72) / 100), "--studio-hero-align": design.heroAlign === "center" ? "center" : "left", "--studio-hero-items": design.heroAlign === "center" ? "center" : "flex-start", "--studio-heading-vw": `${16 * Number(design.headingScale ?? 100) / 100}vw`, "--studio-smoke-opacity": String(Number(design.smokeOpacity ?? .72)), "--studio-smoke-blur": `${Math.max(0, Number(design.smokeBlur ?? 42) - 42)}px`, "--studio-content-width": `${Number(design.contentWidth ?? 1152)}px`, "--studio-button-radius": `${Number(design.buttonRadius ?? 999)}px`, "--studio-font-style": (design.fontStyle === "editorial" ? "Georgia, serif" : design.fontStyle === "classic" ? "Arial, sans-serif" : "inherit"), fontFamily: "var(--studio-font-style, inherit)" } as CSSProperties}>
      <style>{`#root[data-studio-preview="true"] a.rounded-full, #root[data-studio-preview="true"] button.rounded-full { border-radius: var(--studio-button-radius, 999px) !important; }`}</style>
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