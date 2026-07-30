import { Facebook, Instagram, Music2, Youtube, AtSign, Twitter } from "lucide-react";

const ICONS: Record<string, typeof Youtube> = {
  youtube: Youtube,
  tiktok: Music2,
  instagram: Instagram,
  facebook: Facebook,
  x: Twitter,
  threads: AtSign,
  spotify: Music2,
  apple_music: Music2,
};

const LABELS: Record<string, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  threads: "Threads",
  spotify: "Spotify",
  apple_music: "Apple Music",
};

export function SocialLinks({ socials }: { socials?: Record<string, string> | null }) {
  const entries = Object.entries(socials ?? {}).filter(([, url]) => !!url);
  if (entries.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {entries.map(([key, url]) => {
        const Icon = ICONS[key] ?? AtSign;
        return (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={LABELS[key] ?? key}
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-muted-foreground transition-all hover:border-primary hover:text-primary"
          >
            <Icon className="h-4 w-4" />
          </a>
        );
      })}
    </div>
  );
}