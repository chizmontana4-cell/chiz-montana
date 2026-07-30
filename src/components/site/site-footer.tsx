import { Link } from "@tanstack/react-router";
import { SocialLinks } from "@/components/site/social-links";
import type { SiteSettings } from "@/lib/content";

export function SiteFooter({ settings }: { settings?: SiteSettings | null }) {
  return (
    <footer className="border-t border-border/70 bg-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <p className="display text-2xl tracking-[0.26em] text-gold">CHIZ MONTANA</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {settings?.tagline || "Amapiano. Hip-Hop. Drill. Official home of the movement."}
          </p>
          <div className="mt-5">
            <SocialLinks socials={settings?.socials} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Link to="/music" className="text-muted-foreground transition-colors hover:text-primary">Music</Link>
          <Link to="/videos" className="text-muted-foreground transition-colors hover:text-primary">Videos</Link>
          <Link to="/gallery" className="text-muted-foreground transition-colors hover:text-primary">Gallery</Link>
          <Link to="/events" className="text-muted-foreground transition-colors hover:text-primary">Events</Link>
          <Link to="/about" className="text-muted-foreground transition-colors hover:text-primary">About</Link>
          <Link to="/contact" className="text-muted-foreground transition-colors hover:text-primary">Booking</Link>
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-5 text-center text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
        © {new Date().getFullYear()} Chiz Montana
      </div>
    </footer>
  );
}