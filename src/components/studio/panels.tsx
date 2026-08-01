import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, removeMedia } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Panel, Row, StatCard } from "@/components/studio/ui";
import {
  fetchTracks, fetchAlbums, fetchVideos, fetchPhotos, fetchEvents, fetchNews, fetchSettings,
  PHOTO_CATEGORIES, VIDEO_CATEGORIES, SOCIAL_PLATFORMS,
} from "@/lib/content";
import { getSecurityState, updateSecurity } from "@/lib/ghost.functions";
import { askAssistant } from "@/lib/ai.functions";

function useList<T>(key: string, fn: () => Promise<T>) {
  return useQuery({ queryKey: [key], queryFn: fn });
}
function useRefresh() {
  const qc = useQueryClient();
  return (keys: string[]) => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

/* ---------------- Overview ---------------- */
export function OverviewPanel() {
  const { data: tracks = [] } = useList("tracks", fetchTracks);
  const { data: videos = [] } = useList("videos", fetchVideos);
  const { data: photos = [] } = useList("photos", fetchPhotos);
  const { data: events = [] } = useList("events", fetchEvents);
  const { data: messages = [] } = useQuery({
    queryKey: ["messages"],
    queryFn: async () => (await supabase.from("messages").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const plays = tracks.reduce((s, t) => s + (t.play_count ?? 0), 0);
  const views = videos.reduce((s, v) => s + (v.view_count ?? 0), 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Tracks" value={tracks.length} />
        <StatCard label="Videos" value={videos.length} />
        <StatCard label="Photos" value={photos.length} />
        <StatCard label="Events" value={events.length} />
        <StatCard label="Music plays" value={plays} hint="Counted on your site" />
        <StatCard label="Video views" value={views} hint="Counted on your site" />
        <StatCard label="Fan messages" value={messages.length} />
        <StatCard label="Unread" value={messages.filter((m) => !m.is_read).length} />
      </div>
      <Panel title="Top performing" description="Ranked by plays and views on your own site.">
        <div className="grid gap-6 md:grid-cols-2">
          <ul>
            {[...tracks].sort((a, b) => (b.play_count ?? 0) - (a.play_count ?? 0)).slice(0, 5).map((t) => (
              <Row key={t.id} title={t.title} subtitle={`${t.play_count ?? 0} plays`} />
            ))}
            {tracks.length === 0 && <p className="text-sm text-muted-foreground">No tracks yet.</p>}
          </ul>
          <ul>
            {[...videos].sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0)).slice(0, 5).map((v) => (
              <Row key={v.id} title={v.title} subtitle={`${v.view_count ?? 0} views`} />
            ))}
            {videos.length === 0 && <p className="text-sm text-muted-foreground">No videos yet.</p>}
          </ul>
        </div>
      </Panel>
    </div>
  );
}

/* ---------------- Release Center / Music ---------------- */
export function MusicPanel() {
  const { data: tracks = [] } = useList("tracks", fetchTracks);
  const { data: albums = [] } = useList("albums", fetchAlbums);
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const audio = f.get("audio") as File;
    if (!audio || !audio.size) return toast.error("Choose an audio file");
    setBusy(true);
    try {
      const audio_url = await uploadMedia(audio, "audio");
      const coverFile = f.get("cover") as File;
      const cover_url = coverFile && coverFile.size ? await uploadMedia(coverFile, "covers") : null;
      const links: Record<string, string> = {};
      for (const p of SOCIAL_PLATFORMS) {
        const v = String(f.get(`link_${p}`) ?? "").trim();
        if (v) links[p] = v;
      }
      const { error } = await supabase.from("tracks").insert({
        title: String(f.get("title")),
        description: String(f.get("description") || "") || null,
        audio_url,
        cover_url,
        album_id: String(f.get("album_id") || "") || null,
        release_date: String(f.get("release_date") || "") || null,
        credits: String(f.get("credits") || "") || null,
        lyrics: String(f.get("lyrics") || "") || null,
        genre: String(f.get("genre") || "") || null,
        streaming_links: links,
        is_featured: f.get("is_featured") === "on",
      } as never);
      if (error) throw error;
      toast.success("Release published");
      e.currentTarget.reset();
      refresh(["tracks"]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  async function createAlbum(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const coverFile = f.get("cover") as File;
    const cover_url = coverFile && coverFile.size ? await uploadMedia(coverFile, "covers") : null;
    const { error } = await supabase.from("albums").insert({
      title: String(f.get("title")),
      description: String(f.get("description") || "") || null,
      release_date: String(f.get("release_date") || "") || null,
      cover_url,
    } as never);
    if (error) return toast.error(error.message);
    toast.success("Album created");
    e.currentTarget.reset();
    refresh(["albums"]);
  }

  async function del(id: string, paths: (string | null)[]) {
    if (!confirm("Delete this release?")) return;
    for (const p of paths) await removeMedia(p);
    await supabase.from("tracks").delete().eq("id", id);
    refresh(["tracks"]);
  }

  return (
    <div className="space-y-6">
      <Panel title="Release Center" description="Upload a song with artwork, credits, lyrics and streaming links.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <div><Label>Audio file</Label><Input name="audio" type="file" accept="audio/*" required className="mt-1" /></div>
          <div><Label>Cover artwork</Label><Input name="cover" type="file" accept="image/*" className="mt-1" /></div>
          <div><Label>Release date</Label><Input name="release_date" type="date" className="mt-1" /></div>
          <div><Label>Genre</Label><Input name="genre" placeholder="Amapiano" className="mt-1" /></div>
          <div className="md:col-span-2">
            <Label>Album</Label>
            <select name="album_id" className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
              <option value="">Single</option>
              {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </select>
          </div>
          <div className="md:col-span-2"><Label>Description</Label><Textarea name="description" className="mt-1" /></div>
          <div><Label>Credits</Label><Textarea name="credits" className="mt-1" /></div>
          <div><Label>Lyrics</Label><Textarea name="lyrics" className="mt-1" /></div>
          <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
            {SOCIAL_PLATFORMS.map((p) => (
              <div key={p}>
                <Label className="capitalize">{p.replace("_", " ")} link</Label>
                <Input name={`link_${p}`} type="url" className="mt-1" />
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="is_featured" /> Feature as latest release
          </label>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? "Publishing..." : "Publish Release"}</Button>
          </div>
        </form>
      </Panel>

      <Panel title="Albums">
        <form onSubmit={createAlbum} className="grid gap-4 md:grid-cols-2">
          <div><Label>Album title</Label><Input name="title" required className="mt-1" /></div>
          <div><Label>Release date</Label><Input name="release_date" type="date" className="mt-1" /></div>
          <div><Label>Cover</Label><Input name="cover" type="file" accept="image/*" className="mt-1" /></div>
          <div><Label>Description</Label><Input name="description" className="mt-1" /></div>
          <div className="md:col-span-2"><Button type="submit" variant="outline">Create album</Button></div>
        </form>
        <ul className="mt-5">
          {albums.map((a) => (
            <Row key={a.id} title={a.title} subtitle={a.release_date}
              right={<Button size="icon" variant="ghost" onClick={async () => { await supabase.from("albums").delete().eq("id", a.id); refresh(["albums"]); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
        </ul>
      </Panel>

      <Panel title="Your catalogue">
        <ul>
          {tracks.map((t) => (
            <Row key={t.id} title={t.title} subtitle={t.genre}
              right={<Button size="icon" variant="ghost" onClick={() => del(t.id, [t.audio_url, t.cover_url])}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {tracks.length === 0 && <p className="text-sm text-muted-foreground">No releases yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Videos ---------------- */
export function VideoPanel() {
  const { data: videos = [] } = useList("videos", fetchVideos);
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("video") as File;
    const external = String(f.get("external_url") || "").trim();
    if ((!file || !file.size) && !external) return toast.error("Add a video file or a link");
    setBusy(true);
    try {
      const video_url = file && file.size ? await uploadMedia(file, "videos") : external;
      const thumbFile = f.get("thumb") as File;
      const thumbnail_url = thumbFile && thumbFile.size ? await uploadMedia(thumbFile, "thumbnails") : null;
      const { error } = await supabase.from("videos").insert({
        title: String(f.get("title")),
        description: String(f.get("description") || "") || null,
        video_url,
        external_url: external || null,
        thumbnail_url,
        category: String(f.get("category") || "music-video"),
        is_featured: f.get("is_featured") === "on",
      } as never);
      if (error) throw error;
      toast.success("Video published");
      e.currentTarget.reset();
      refresh(["videos"]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <Panel title="Upload video" description="Upload a file or paste a YouTube link.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <div><Label>Video file</Label><Input name="video" type="file" accept="video/*" className="mt-1" /></div>
          <div><Label>Or external link</Label><Input name="external_url" type="url" className="mt-1" /></div>
          <div><Label>Thumbnail</Label><Input name="thumb" type="file" accept="image/*" className="mt-1" /></div>
          <div>
            <Label>Category</Label>
            <select name="category" className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
              {VIDEO_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="md:col-span-2"><Label>Description</Label><Textarea name="description" className="mt-1" /></div>
          <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="is_featured" /> Featured video</label>
          <div className="md:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Uploading..." : "Publish Video"}</Button></div>
        </form>
      </Panel>
      <Panel title="Your videos">
        <ul>
          {videos.map((v) => (
            <Row key={v.id} title={v.title} subtitle={v.category}
              right={<Button size="icon" variant="ghost" onClick={async () => {
                if (!confirm("Delete video?")) return;
                await removeMedia(v.video_url); await removeMedia(v.thumbnail_url);
                await supabase.from("videos").delete().eq("id", v.id); refresh(["videos"]);
              }}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {videos.length === 0 && <p className="text-sm text-muted-foreground">No videos yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Gallery ---------------- */
export function GalleryPanel() {
  const { data: photos = [] } = useList("photos", fetchPhotos);
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const files = (f.getAll("images") as File[]).filter((x) => x.size);
    if (!files.length) return toast.error("Choose at least one photo");
    setBusy(true);
    try {
      for (const file of files) {
        const image_url = await uploadMedia(file, "photos");
        await supabase.from("photos").insert({
          image_url,
          caption: String(f.get("caption") || "") || null,
          category: String(f.get("category") || "professional"),
        } as never);
      }
      toast.success("Photos uploaded");
      e.currentTarget.reset();
      refresh(["photos"]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <Panel title="Upload photos">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div><Label>Photos</Label><Input name="images" type="file" accept="image/*" multiple required className="mt-1" /></div>
          <div>
            <Label>Category</Label>
            <select name="category" className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
              {PHOTO_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="md:col-span-2"><Label>Caption</Label><Input name="caption" className="mt-1" /></div>
          <div className="md:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Uploading..." : "Upload"}</Button></div>
        </form>
      </Panel>
      <Panel title="Gallery">
        <ul>
          {photos.map((p) => (
            <Row key={p.id} title={p.caption || p.category} subtitle={p.category}
              right={<Button size="icon" variant="ghost" onClick={async () => {
                await removeMedia(p.image_url);
                await supabase.from("photos").delete().eq("id", p.id); refresh(["photos"]);
              }}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {photos.length === 0 && <p className="text-sm text-muted-foreground">No photos yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Events ---------------- */
export function EventsPanel() {
  const { data: events = [] } = useList("events", fetchEvents);
  const refresh = useRefresh();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const poster = f.get("poster") as File;
    const poster_url = poster && poster.size ? await uploadMedia(poster, "posters") : null;
    const { error } = await supabase.from("events").insert({
      title: String(f.get("title")),
      venue: String(f.get("venue") || "") || null,
      city: String(f.get("city") || "") || null,
      country: String(f.get("country") || "") || null,
      starts_at: new Date(String(f.get("starts_at"))).toISOString(),
      ticket_url: String(f.get("ticket_url") || "") || null,
      description: String(f.get("description") || "") || null,
      poster_url,
    } as never);
    if (error) return toast.error(error.message);
    toast.success("Event added");
    e.currentTarget.reset();
    refresh(["events"]);
  }
  return (
    <div className="space-y-6">
      <Panel title="Add event">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <div><Label>Date & time</Label><Input name="starts_at" type="datetime-local" required className="mt-1" /></div>
          <div><Label>Venue</Label><Input name="venue" className="mt-1" /></div>
          <div><Label>City</Label><Input name="city" className="mt-1" /></div>
          <div><Label>Country</Label><Input name="country" className="mt-1" /></div>
          <div><Label>Ticket link</Label><Input name="ticket_url" type="url" className="mt-1" /></div>
          <div><Label>Poster</Label><Input name="poster" type="file" accept="image/*" className="mt-1" /></div>
          <div className="md:col-span-2"><Label>Description</Label><Textarea name="description" className="mt-1" /></div>
          <div className="md:col-span-2"><Button type="submit">Add event</Button></div>
        </form>
      </Panel>
      <Panel title="Scheduled shows">
        <ul>
          {events.map((ev) => (
            <Row key={ev.id} title={ev.title} subtitle={`${new Date(ev.starts_at).toLocaleString()} · ${ev.city ?? ""}`}
              right={<Button size="icon" variant="ghost" onClick={async () => { await supabase.from("events").delete().eq("id", ev.id); refresh(["events"]); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {events.length === 0 && <p className="text-sm text-muted-foreground">No events yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- News ---------------- */
export function NewsPanel() {
  const { data: news = [] } = useList("news", fetchNews);
  const refresh = useRefresh();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const cover = f.get("cover") as File;
    const cover_url = cover && cover.size ? await uploadMedia(cover, "news") : null;
    const { error } = await supabase.from("news").insert({
      title: String(f.get("title")),
      body: String(f.get("body") || "") || null,
      cover_url,
      is_published: true,
    } as never);
    if (error) return toast.error(error.message);
    toast.success("Post published");
    e.currentTarget.reset();
    refresh(["news"]);
  }
  return (
    <div className="space-y-6">
      <Panel title="New post" description="Announcements and news for your fans.">
        <form onSubmit={submit} className="grid gap-4">
          <div><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <div><Label>Cover image</Label><Input name="cover" type="file" accept="image/*" className="mt-1" /></div>
          <div><Label>Body</Label><Textarea name="body" rows={6} className="mt-1" /></div>
          <div><Button type="submit">Publish</Button></div>
        </form>
      </Panel>
      <Panel title="Posts">
        <ul>
          {news.map((n) => (
            <Row key={n.id} title={n.title} subtitle={new Date(n.published_at).toLocaleDateString()}
              right={<Button size="icon" variant="ghost" onClick={async () => { await supabase.from("news").delete().eq("id", n.id); refresh(["news"]); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {news.length === 0 && <p className="text-sm text-muted-foreground">No posts yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Messages ---------------- */
export function MessagesPanel() {
  const { data: messages = [] } = useQuery({
    queryKey: ["messages"],
    queryFn: async () => (await supabase.from("messages").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const refresh = useRefresh();
  return (
    <Panel title="Fan & booking messages">
      <ul className="space-y-4">
        {messages.map((m) => (
          <li key={m.id} className="rounded-xl border border-border/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{m.name} · <span className="text-muted-foreground">{m.email}</span></p>
              <span className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()}</span>
            </div>
            {m.subject && <p className="mt-1 text-sm text-primary">{m.subject}</p>}
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={async () => { await supabase.from("messages").update({ is_read: !m.is_read }).eq("id", m.id); refresh(["messages"]); }}>
                Mark {m.is_read ? "unread" : "read"}
              </Button>
              <Button size="sm" variant="ghost" onClick={async () => { await supabase.from("messages").delete().eq("id", m.id); refresh(["messages"]); }}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </li>
        ))}
        {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      </ul>
    </Panel>
  );
}

/* ---------------- Settings ---------------- */
export function SettingsPanel() {
  const { data: settings } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const refresh = useRefresh();
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const profile = f.get("profile") as File;
      const hero = f.get("hero") as File;
      const socials: Record<string, string> = {};
      for (const p of SOCIAL_PLATFORMS) {
        const v = String(f.get(`s_${p}`) ?? "").trim();
        if (v) socials[p] = v;
      }
      const patch: Record<string, unknown> = {
        tagline: String(f.get("tagline") || "") || null,
        biography: String(f.get("biography") || "") || null,
        journey: String(f.get("journey") || "") || null,
        booking_email: String(f.get("booking_email") || "") || null,
        genres: String(f.get("genres") || "").split(",").map((g) => g.trim()).filter(Boolean),
        socials,
      };
      if (profile && profile.size) patch.profile_image_url = await uploadMedia(profile, "brand");
      if (hero && hero.size) patch.hero_image_url = await uploadMedia(hero, "brand");
      const { error } = await supabase.from("site_settings").update(patch as never).eq("id", settings.id);
      if (error) throw error;
      toast.success("Settings saved");
      refresh(["site_settings"]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally { setSaving(false); }
  }

  if (!settings) return <Panel title="Website settings"><p className="text-sm text-muted-foreground">Loading…</p></Panel>;

  return (
    <Panel title="Website settings" description="Branding, biography and social links shown on the public site.">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <div><Label>Artist profile picture</Label><Input name="profile" type="file" accept="image/*" className="mt-1" /></div>
        <div><Label>Hero background</Label><Input name="hero" type="file" accept="image/*" className="mt-1" /></div>
        <div className="md:col-span-2"><Label>Tagline</Label><Input name="tagline" defaultValue={settings.tagline ?? ""} className="mt-1" /></div>
        <div className="md:col-span-2"><Label>Biography</Label><Textarea name="biography" rows={6} defaultValue={settings.biography ?? ""} className="mt-1" /></div>
        <div className="md:col-span-2"><Label>Music journey</Label><Textarea name="journey" rows={5} defaultValue={settings.journey ?? ""} className="mt-1" /></div>
        <div><Label>Genres (comma separated)</Label><Input name="genres" defaultValue={(settings.genres ?? []).join(", ")} className="mt-1" /></div>
        <div><Label>Booking email</Label><Input name="booking_email" type="email" defaultValue={settings.booking_email ?? ""} className="mt-1" /></div>
        <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
          {SOCIAL_PLATFORMS.map((p) => (
            <div key={p}>
              <Label className="capitalize">{p.replace("_", " ")}</Label>
              <Input name={`s_${p}`} type="url" defaultValue={settings.socials?.[p] ?? ""} className="mt-1" />
            </div>
          ))}
        </div>
        <div className="md:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button></div>
      </form>
    </Panel>
  );
}

/* ---------------- Security ---------------- */
export function SecurityPanel() {
  const state = useQuery({ queryKey: ["security"], queryFn: () => getSecurityState() });
  const save = useServerFn(updateSecurity);
  const [taps, setTaps] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await save({
        data: {
          currentCode: String(f.get("current")),
          newCode: String(f.get("next") || "") || undefined,
          gesture: taps.length === 4 ? taps : undefined,
          icon: (String(f.get("icon")) || undefined) as never,
          inactivityMinutes: Number(f.get("inactivity")) || undefined,
        },
      });
      if (!res.ok) toast.error("Current access code is incorrect");
      else { toast.success("Security updated"); setTaps([]); state.refetch(); }
    } catch {
      toast.error("Could not update security");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <Panel title="Security" description="Change your access code, secret gesture, hidden icon and auto-logout.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div><Label>Current access code</Label><Input name="current" type="password" required className="mt-1" /></div>
          <div><Label>New access code (optional)</Label><Input name="next" type="password" minLength={8} className="mt-1" /></div>
          <div>
            <Label>Hidden icon</Label>
            <select name="icon" defaultValue={state.data?.icon ?? "vinyl"} className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
              <option value="vinyl">Gold vinyl record</option>
              <option value="crown">Crown</option>
              <option value="note">Music note</option>
              <option value="headphones">Headphones</option>
              <option value="microphone">Microphone</option>
            </select>
          </div>
          <div><Label>Auto logout after (minutes)</Label><Input name="inactivity" type="number" min={1} max={240} defaultValue={state.data?.inactivityMinutes ?? 20} className="mt-1" /></div>
          <div className="md:col-span-2">
            <Label>New secret gesture (tap 4 circles)</Label>
            <div className="mt-3 grid w-40 grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <button key={i} type="button" onClick={() => setTaps((t) => (t.length >= 4 ? [i] : [...t, i]))}
                  className={`h-12 w-12 rounded-full border ${taps.includes(i) ? "border-primary bg-primary/20" : "border-border"}`} />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Taps: {taps.length}/4 (leave empty to keep current)</p>
          </div>
          <div className="md:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Saving..." : "Update security"}</Button></div>
        </form>
      </Panel>
      <Panel title="Access history">
        <ul>
          {(state.data?.history ?? []).map((h) => (
            <Row key={h.id} title={`${h.kind} — ${h.success ? "success" : "failed"}`} subtitle={new Date(h.created_at).toLocaleString()} />
          ))}
          {!state.data?.history?.length && <p className="text-sm text-muted-foreground">No activity yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- AI Assistant ---------------- */
export function AIPanel() {
  const ask = useServerFn(askAssistant);
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(prompt?: string) {
    const text = (prompt ?? input).trim();
    if (!text) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await ask({ data: { messages: next } });
      if (res.error) toast.error(res.error);
      else setMessages([...next, { role: "assistant", content: res.content ?? "" }]);
    } catch {
      toast.error("Assistant unavailable");
    } finally { setBusy(false); }
  }

  const quick = [
    "Write 3 Instagram captions for my new Amapiano single",
    "Give me 20 hashtags for a drill music video",
    "Best times to post this week for a South African audience",
    "Draft a release announcement for Friday",
  ];

  return (
    <Panel title="AI Assistant" description="Captions, hashtags, titles, posting times, announcements and fan replies.">
      <div className="flex flex-wrap gap-2">
        {quick.map((q) => (
          <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary">
            {q}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <div className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-primary/15 text-foreground" : "border border-border/60 bg-card/60 text-muted-foreground"}`}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-muted-foreground">Thinking…</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-5 flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask your assistant…" />
        <Button type="submit" disabled={busy}><Send className="h-4 w-4" /></Button>
      </form>
    </Panel>
  );
}

/* ---------------- Social Media Hub ---------------- */
export function SocialPanel() {
  const { data: settings } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const platforms = ["youtube", "instagram", "facebook", "tiktok", "threads", "x"] as const;
  return (
    <div className="space-y-6">
      <Panel title="Social Media Hub" description="Connection status for each platform.">
        <ul>
          {platforms.map((p) => {
            const linked = Boolean(settings?.socials?.[p]);
            return (
              <Row key={p} title={p.toUpperCase()} subtitle={linked ? settings?.socials?.[p] : "No profile link set"}
                right={<span className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-widest ${linked ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {linked ? "Profile linked" : "Not linked"}
                </span>} />
            );
          })}
        </ul>
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Automated publishing requires official app review and approved API access from each platform
          (YouTube Data API, Instagram/Facebook Graph API, TikTok Content Posting API, X API). Once you have
          approved developer credentials for a platform, that platform can be switched on here for one-click
          publishing. Until then, use the AI Assistant to prepare the caption and hashtags, then post from the
          platform app — nothing here will pretend a post succeeded.
        </p>
      </Panel>
      <Panel title="Publish Once — draft">
        <PublishDraft />
      </Panel>
    </div>
  );
}

function PublishDraft() {
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const ask = useServerFn(askAssistant);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-4">
      <div><Label>Caption</Label><Textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} className="mt-1" /></div>
      <div><Label>Hashtags</Label><Textarea rows={2} value={hashtags} onChange={(e) => setHashtags(e.target.value)} className="mt-1" /></div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy || !caption} onClick={async () => {
          setBusy(true);
          try {
            const res = await ask({ data: { messages: [{ role: "user", content: `Give me 20 relevant hashtags (space separated, no numbering) for this post: ${caption}` }] } });
            if (res.content) setHashtags(res.content);
          } finally { setBusy(false); }
        }}>Generate hashtags</Button>
        <Button type="button" onClick={() => {
          navigator.clipboard.writeText(`${caption}\n\n${hashtags}`);
          toast.success("Post copied — paste it into your platform app");
        }}>Copy post</Button>
      </div>
    </div>
  );
}

export function useInactivityLogout(minutes: number, onTimeout: () => void) {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(t);
      t = setTimeout(onTimeout, minutes * 60_000);
    };
    const events = ["mousemove", "keydown", "click", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [minutes, onTimeout]);
}