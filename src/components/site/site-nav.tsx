import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/music", label: "Music" },
  { to: "/videos", label: "Videos" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/events", label: "Events" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled ? "border-b border-white/10 bg-[#090909]/90 shadow-lg shadow-black/20 backdrop-blur-2xl" : "bg-gradient-to-b from-black/50 to-transparent")}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8">
        <Link to="/" onClick={() => setOpen(false)} className="display flex shrink-0 items-center gap-2 text-lg tracking-[0.2em] text-gold sm:text-xl">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-primary/50 text-[10px] tracking-normal text-primary">CM</span>
          <span>CHIZ <span className="text-white">MONTANA</span></span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} activeOptions={{ exact: l.to === "/" }} activeProps={{ className: "text-primary after:scale-x-100" }} className="nav-link relative py-2 text-[9px] font-bold uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Link to="/music" className="inline-flex h-10 items-center gap-2 rounded-full border border-primary/45 px-5 text-[9px] font-extrabold uppercase tracking-[0.17em] text-primary transition hover:bg-primary hover:text-black">Listen now <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>

        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white transition hover:border-primary/50 lg:hidden">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && <nav className="border-t border-white/10 bg-[#090909]/[0.98] px-5 pb-6 pt-3 shadow-2xl backdrop-blur-2xl lg:hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2">
          {LINKS.map((l, index) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} activeOptions={{ exact: l.to === "/" }} activeProps={{ className: "mobile-nav-active" }} className={cn("rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 transition hover:border-primary/40 hover:text-primary", index === 0 && "col-span-2")}>
              <span className="mr-3 text-primary/50">0{index + 1}</span>{l.label}
            </Link>
          ))}
        </div>
        <Link to="/music" onClick={() => setOpen(false)} className="mx-auto mt-3 flex max-w-7xl items-center justify-center gap-2 rounded-xl bg-primary py-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-black">Listen to the music <ArrowUpRight className="h-4 w-4" /></Link>
      </nav>}
    </header>
  );
}
