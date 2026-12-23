import { supabase } from "@/integrations/supabase/client";
import { signedUrl } from "@/lib/media";

export type Track = {
  id: string;
  title: string;
  description: string | null;
  audio_url: string;
  cover_url: string | null;
  video_url: string | null;
  artist_name: string | null;
  preview_start: number;
  preview_end: number | null;
  album_id: string | null;
  release_date: string | null;
  credits: string | null;
  lyrics: string | null;
  genre: string | null;
  streaming_links: Record<string, string>;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  play_count: number;
  created_at: string;
};

export type Album = {
  id: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  release_date: string | null;
  streaming_links: Record<string, string>;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
};

export type Video = {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  preview_start: number;
  preview_end: number | null;
  category: string;
  external_url: string | null;
  is_featured: boolean;
  sort_order: number;
  view_count: number;
  created_at: string;
};

export type Photo = {
  id: string;
  caption: string | null;
  image_url: string;
  category: string;
  sort_order: number;
  created_at: string;
};

export type EventRow = {
  id: string;
  title: string;
  description: string | null;
  venue: string | null;
  city: string | null;
  country: string | null;
  starts_at: string;
  ticket_url: string | null;
  poster_url: string | null;
  is_published: boolean;
};

export type NewsRow = {
  id: string;
  title: string;
  body: string | null;
  cover_url: string | null;
  is_published: boolean;
  published_at: string;
};

export type SiteSettings = {
  id: string;
  tagline: string | null;
  biography: string | null;
  journey: string | null;
  genres: string[];
  hero_image_url: string | null;
  hero_video_url: string | null;
  profile_image_url: string | null;
  booking_email: string | null;
  socials: Record<string, string>;
};

export const SOCIAL_PLATFORMS = [
  "youtube",
  "tiktok",
  "instagram",
  "facebook",
  "x",
  "threads",
  "spotify",
  "apple_music",
] as const;

/** Streaming destinations offered on releases (Music Module). */
export const STREAMING_PLATFORMS = [
  { value: "spotify", label: "Spotify" },
  { value: "apple_music", label: "Apple Music" },
  { value: "youtube_music", label: "YouTube Music" },
  { value: "deezer", label: "Deezer" },
  { value: "audiomack", label: "Audiomack" },
  { value: "boomplay", label: "Boomplay" },
  { value: "soundcloud", label: "SoundCloud" },
  { value: "tidal", label: "Tidal" },
  { value: "other", label: "Other platform" },
] as const;

export const VIDEO_CATEGORIES = [
  { value: "music-video", label: "Music Videos" },
  { value: "live", label: "Live" },
  { value: "behind-the-scenes", label: "Behind the Scenes" },
  { value: "interview", label: "Interviews" },
];

export const PHOTO_CATEGORIES = [
  { value: "professional", label: "Professional" },
  { value: "studio", label: "Studio" },
  { value: "live", label: "Live" },
];

export async function fetchTracks() {
  const { data } = await supabase
    .from("tracks")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  // Public catalogue: a song is only public once a preview section has been cut.
  return ((data ?? []) as unknown as Track[]).filter(
    (t) => t.is_published !== false && !!t.preview_end && t.preview_end > (t.preview_start ?? 0),
  );
}

/** Admin-only: every track, including private ones awaiting a preview. */
export async function fetchAllTracks() {
  const { data } = await supabase
    .from("tracks")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Track[];
}

export async function fetchAlbums() {
  const { data } = await supabase
    .from("albums")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Album[];
}

export async function fetchVideos() {
  const { data } = await supabase
    .from("videos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  // Uploaded (private) videos are public only after a preview section is cut.
  return ((data ?? []) as unknown as Video[]).filter(
    (v) => /^https?:\/\//i.test(v.video_url) || (!!v.preview_end && v.preview_end > (v.preview_start ?? 0)),
  );
}

/** Admin-only: every video, including private ones awaiting a preview. */
export async function fetchAllVideos() {
  const { data } = await supabase
    .from("videos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Video[];
}

export async function fetchPhotos() {
  const { data } = await supabase
    .from("photos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Photo[];
}

export async function fetchEvents() {
  const { data } = await supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: true });
  return (data ?? []) as unknown as EventRow[];
}

export async function fetchNews() {
  const { data } = await supabase
    .from("news")
    .select("*")
    .order("published_at", { ascending: false });
  return (data ?? []) as unknown as NewsRow[];
}

export async function fetchSettings() {
  const { data, error } = await supabase.from("site_settings").select("*").limit(1).maybeSingle();
  if (error) throw new Error(`Could not load website settings: ${error.message}`);
  return (data ?? null) as unknown as SiteSettings | null;
}

export async function resolveUrl(path: string | null | undefined) {
  return signedUrl(path);
}