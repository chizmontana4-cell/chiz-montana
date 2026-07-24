import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { signedUrl } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Play, Music, Video as VideoIcon, Instagram, Youtube, Mail } from "lucide-react";

const TITLE = "Chiz Montana — Official Artist Site";
const DESC = "Official home of Chiz Montana. Stream the latest music, watch new videos, and stay close to the movement.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Track = { id: string; title: string; description: string | null; audio_url: string; cover_url: string | null; created_at: string };
type Video = { id: string; title: string; description: string | null; video_url: string; thumbnail_url: string | null; created_at: string };

function Index() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);

  useEffect(() => {
    supabase.from("tracks").select("*").order("created_at", { ascending: false }).then(({ data }) => setTracks((data as Track[]) ?? []));
    supabase.from("videos").select("*").order("created_at", { ascending: false }).then(({ data }) => setVideos((data as Video[]) ?? []));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <Hero />
      <MusicSection tracks={tracks} />
      <VideoSection videos={videos} />
      <About />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-md bg-background/70 border-b border-border">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
        <Link to="/" className="display text-2xl tracking-widest text-primary text-glow">CHIZ MONTANA</Link>
        <nav className="hidden md:flex items-center gap-8 text-sm uppercase tracking-wider text-muted-foreground">
          <a href="#music" className="hover:text-primary transition">Music</a>
          <a href="#videos" className="hover:text-primary transition">Videos</a>
          <a href="#about" className="hover:text-primary transition">About</a>
          <a href="#contact" className="hover:text-primary transition">Contact</a>
        </nav>
        <Link to="/auth">
          <Button variant="outline" size="sm" className="border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground">
            Admin
          </Button>
        </Link>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative pt-32 pb-24 overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-primary/80 mb-6">Official Artist Site</p>
        <h1 className="display text-6xl sm:text-8xl md:text-9xl leading-none text-primary text-glow">
          CHIZ<br/>MONTANA
        </h1>
        <p className="mt-8 max-w-xl mx-auto text-muted-foreground text-lg">
          New sound. New wave. The movement starts here.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <a href="#music">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 ring-glow">
              <Play className="mr-2 h-5 w-5" /> Listen Now
            </Button>
          </a>
          <a href="#videos">
            <Button size="lg" variant="outline" className="border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground">
              Watch Videos
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}

function SectionHeader({ eyebrow, title, icon: Icon }: { eyebrow: string; title: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex items-end justify-between mb-10">
      <div>
        <p className="text-xs uppercase tracking-[0.4em] text-primary/80 mb-2 flex items-center gap-2">
          <Icon className="h-3.5 w-3.5" /> {eyebrow}
        </p>
        <h2 className="display text-4xl sm:text-5xl text-foreground">{title}</h2>
      </div>
      <div className="hidden sm:block h-px flex-1 bg-border ml-8" />
    </div>
  );
}

function MusicSection({ tracks }: { tracks: Track[] }) {
  return (
    <section id="music" className="py-24 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeader eyebrow="Discography" title="Music" icon={Music} />
        {tracks.length === 0 ? (
          <EmptyState label="No tracks released yet. Check back soon." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tracks.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function TrackCard({ track }: { track: Track }) {
  const [audio, setAudio] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  useEffect(() => {
    signedUrl(track.audio_url).then(setAudio);
    signedUrl(track.cover_url).then(setCover);
  }, [track.audio_url, track.cover_url]);

  return (
    <article className="group bg-card border border-border rounded-lg overflow-hidden hover:border-primary/60 transition">
      <div className="flex gap-4 p-4">
        <div className="w-24 h-24 shrink-0 bg-muted rounded overflow-hidden">
          {cover ? <img src={cover} alt={track.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-primary/40"><Music /></div>}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{track.title}</h3>
          {track.description && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{track.description}</p>}
          {audio && (
            <audio controls src={audio} className="mt-3 w-full h-9" preload="none" />
          )}
        </div>
      </div>
    </article>
  );
}

function VideoSection({ videos }: { videos: Video[] }) {
  return (
    <section id="videos" className="py-24 border-t border-border bg-card/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeader eyebrow="Visuals" title="Videos" icon={VideoIcon} />
        {videos.length === 0 ? (
          <EmptyState label="No videos uploaded yet." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {videos.map((v) => <VideoCard key={v.id} video={v} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function VideoCard({ video }: { video: Video }) {
  const [url, setUrl] = useState<string | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => {
    signedUrl(video.video_url).then(setUrl);
    signedUrl(video.thumbnail_url).then(setThumb);
  }, [video.video_url, video.thumbnail_url]);

  return (
    <article className="bg-card border border-border rounded-lg overflow-hidden hover:border-primary/60 transition">
      <div className="aspect-video bg-muted">
        {url ? (
          <video controls poster={thumb ?? undefined} src={url} className="w-full h-full object-cover" preload="none" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-primary/40"><VideoIcon /></div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-foreground">{video.title}</h3>
        {video.description && <p className="text-sm text-muted-foreground mt-1">{video.description}</p>}
      </div>
    </article>
  );
}

function About() {
  return (
    <section id="about" className="py-24 border-t border-border">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-primary/80 mb-4">The Artist</p>
        <h2 className="display text-4xl sm:text-5xl text-foreground mb-6">About Chiz Montana</h2>
        <p className="text-muted-foreground leading-relaxed">
          This is your space. Update this section from the admin dashboard with your story,
          your influences, and everything you want the world to know.
        </p>
      </div>
    </section>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="border border-dashed border-border rounded-lg py-16 text-center text-muted-foreground">
      {label}
    </div>
  );
}

function Footer() {
  return (
    <footer id="contact" className="border-t border-border py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <p className="display text-xl text-primary tracking-widest">CHIZ MONTANA</p>
          <p className="text-xs text-muted-foreground mt-1">© {new Date().getFullYear()} All rights reserved.</p>
        </div>
        <div className="flex items-center gap-4 text-muted-foreground">
          <a href="#" aria-label="Instagram" className="hover:text-primary transition"><Instagram className="h-5 w-5" /></a>
          <a href="#" aria-label="YouTube" className="hover:text-primary transition"><Youtube className="h-5 w-5" /></a>
          <a href="#" aria-label="Email" className="hover:text-primary transition"><Mail className="h-5 w-5" /></a>
        </div>
      </div>
    </footer>
  );
}
