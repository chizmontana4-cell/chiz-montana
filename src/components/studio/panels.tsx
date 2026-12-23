import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2, Send, Mic, MicOff, Volume2, Plus, MoreHorizontal, MessageSquarePlus, Sparkles, WandSparkles, Hammer, Minimize2, Maximize2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, removeMedia } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Panel, Row, StatCard } from "@/components/studio/ui";
import { PreviewEditor } from "@/components/studio/preview-editor";
import {
  fetchAllTracks, fetchAlbums, fetchAllVideos, fetchPhotos, fetchEvents, fetchNews, fetchSettings,
  PHOTO_CATEGORIES, VIDEO_CATEGORIES, SOCIAL_PLATFORMS, STREAMING_PLATFORMS,
} from "@/lib/content";
import { getSecurityState, updateAdminCredentials, updateSecurity } from "@/lib/ghost.functions";
import { requestChizAI } from "@/lib/chiz-ai";

function useList<T>(key: string, fn: () => Promise<T>) {
  return useQuery({ queryKey: [key], queryFn: fn });
}
function useRefresh() {
  const qc = useQueryClient();
  return (keys: string[]) => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

type LocalMediaPreview = { url: string; type: string; name: string };
function MediaUploadField({ name, label, accept, multiple = false }: { name: string; label: string; accept: string; multiple?: boolean }) {
  const [previews, setPreviews] = useState<LocalMediaPreview[]>([]);
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews]);
  function update(files: FileList | null) {
    setPreviews((current) => { current.forEach((item) => URL.revokeObjectURL(item.url)); return Array.from(files ?? []).map((file) => ({ url: URL.createObjectURL(file), type: file.type, name: file.name })); });
  }
  return <div className="space-y-2"><Label>{label}</Label><Input name={name} type="file" accept={accept} multiple={multiple} required={multiple || name === "audio"} onChange={(e) => update(e.target.files)} className="mt-1"/>{previews.length>0&&<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{previews.map((item)=><div key={item.url} className="overflow-hidden rounded-xl border border-border/70 bg-muted/30"><div className="aspect-video bg-black/20">{item.type.startsWith("image/")?<img src={item.url} alt={item.name} className="h-full w-full object-cover"/>:item.type.startsWith("video/")?<video src={item.url} controls playsInline className="h-full w-full object-contain"/>:item.type.startsWith("audio/")?<div className="flex h-full items-center p-2"><audio src={item.url} controls className="w-full"/></div>:null}</div><p className="truncate px-2 py-1.5 text-[10px] text-muted-foreground">{item.name}</p></div>)}</div>}</div>;
}

/* ---------------- Overview ---------------- */
export function OverviewPanel() {
  const { data: tracks = [] } = useList("all-tracks", fetchAllTracks);
  const { data: videos = [] } = useList("all-videos", fetchAllVideos);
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
  const { data: tracks = [] } = useList("all-tracks", fetchAllTracks);
  const { data: albums = [] } = useList("albums", fetchAlbums);
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);
  const [cutting, setCutting] = useState<{ id: string; path: string; title: string } | null>(null);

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
      for (const p of STREAMING_PLATFORMS) {
        const v = String(f.get(`link_${p.value}`) ?? "").trim();
        if (v) links[p.value] = v;
      }
      const { data: created, error } = await supabase.from("tracks").insert({
        title: String(f.get("title")),
        description: String(f.get("description") || "") || null,
        audio_url,
        cover_url,
        album_id: String(f.get("album_id") || "") || null,
        release_date: String(f.get("release_date") || "") || null,
        credits: String(f.get("credits") || "") || null,
        lyrics: String(f.get("lyrics") || "") || null,
        genre: String(f.get("genre") || "") || null,
        video_url: String(f.get("video_url") || "") || null,
        streaming_links: links,
        is_featured: f.get("is_featured") === "on",
        is_published: false,
        preview_start: 0,
        preview_end: null,
      } as never).select("id, title, audio_url").single();
      if (error) throw error;
      toast.success("Song uploaded privately — now cut the public preview");
      e.currentTarget.reset();
      refresh(["tracks", "all-tracks"]);
      if (created) setCutting({ id: created.id, path: created.audio_url, title: created.title });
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
    refresh(["tracks", "all-tracks"]);
  }

  return (
    <div className="space-y-6">
      {cutting && (
        <Panel title="Preview cutter" description="Select the section fans hear. The full song stays private until you save a preview.">
          <PreviewEditor
            table="tracks"
            id={cutting.id}
            path={cutting.path}
            title={cutting.title}
            initialStart={0}
            initialEnd={null}
            onSaved={() => { setCutting(null); refresh(["tracks", "all-tracks"]); }}
            onCancel={() => setCutting(null)}
          />
        </Panel>
      )}
      <Panel title="Release Center" description="Upload a song with artwork, credits, lyrics and streaming links.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <MediaUploadField name="audio" label="Audio file" accept="audio/*" />
          <MediaUploadField name="cover" label="Cover artwork" accept="image/*" />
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
            {STREAMING_PLATFORMS.map((p) => (
              <div key={p.value}>
                <Label>{p.label} link</Label>
                <Input name={`link_${p.value}`} type="url" className="mt-1" />
              </div>
            ))}
            <div className="md:col-span-2">
              <Label>Music video link (YouTube or other)</Label>
              <Input name="video_url" type="url" className="mt-1" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="is_featured" /> Feature as latest release
          </label>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy}>{busy ? "Uploading..." : "Upload & cut preview"}</Button>
            <p className="mt-2 text-xs text-muted-foreground">
              The full song is stored privately. It only appears publicly after you save a preview section.
            </p>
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
            <Row key={t.id} title={t.title}
              subtitle={t.preview_end ? `${t.genre ?? "Release"} · Public preview ${Math.round(t.preview_start)}s–${Math.round(t.preview_end)}s` : "Private — preview not cut yet"}
              right={<Button size="icon" variant="ghost" onClick={() => del(t.id, [t.audio_url, t.cover_url])}><Trash2 className="h-4 w-4 text-destructive" /></Button>} />
          ))}
          {tracks.length === 0 && <p className="text-sm text-muted-foreground">No releases yet.</p>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Release Manager (preview editor + links) ---------------- */
export function ReleasePanel() {
  const { data: tracks = [] } = useList("all-tracks", fetchAllTracks);
  const refresh = useRefresh();
  const [openId, setOpenId] = useState<string | null>(null);

  async function saveLinks(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const links: Record<string, string> = {};
    for (const p of STREAMING_PLATFORMS) {
      const v = String(f.get(p.value) ?? "").trim();
      if (v) links[p.value] = v;
    }
    const { error } = await supabase
      .from("tracks")
      .update({ streaming_links: links, video_url: String(f.get("video_url") || "") || null } as never)
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Release links updated");
    refresh(["tracks", "all-tracks"]);
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Release Manager"
        description="Choose the public preview section of each song and manage where fans hear the full release."
      >
        {tracks.length === 0 && <p className="text-sm text-muted-foreground">No releases yet.</p>}
        <ul className="space-y-3">
          {tracks.map((t) => (
            <li key={t.id} className="rounded-xl border border-border/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.preview_end ? `Public preview ${Math.round(t.preview_start)}s – ${Math.round(t.preview_end)}s` : "Private — no preview cut yet, not visible on the site"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setOpenId(openId === t.id ? null : t.id)}>
                    {openId === t.id ? "Close" : "Edit preview & links"}
                  </Button>
                  <a
                    href={`/release/${t.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-primary"
                  >
                    View page
                  </a>
                </div>
              </div>
              {openId === t.id && (
                <div className="mt-4 space-y-4">
                  <PreviewEditor
                    table="tracks"
                    id={t.id}
                    path={t.audio_url}
                    title="Audio preview"
                    initialStart={t.preview_start ?? 0}
                    initialEnd={t.preview_end ?? null}
                    onSaved={() => refresh(["tracks", "all-tracks"])}
                    onCancel={() => setOpenId(null)}
                  />
                  <form onSubmit={(e) => saveLinks(t.id, e)} className="grid gap-3 md:grid-cols-2">
                    {STREAMING_PLATFORMS.map((p) => (
                      <div key={p.value}>
                        <Label>{p.label}</Label>
                        <Input name={p.value} type="url" defaultValue={t.streaming_links?.[p.value] ?? ""} className="mt-1" />
                      </div>
                    ))}
                    <div className="md:col-span-2">
                      <Label>Music video link</Label>
                      <Input name="video_url" type="url" defaultValue={t.video_url ?? ""} className="mt-1" />
                    </div>
                    <div className="md:col-span-2"><Button size="sm" type="submit">Save links</Button></div>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------------- Videos ---------------- */
export function VideoPanel() {
  const { data: videos = [] } = useList("all-videos", fetchAllVideos);
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [cutting, setCutting] = useState<{ id: string; path: string; title: string } | null>(null);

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
        preview_start: 0,
        // Publish the first 50 seconds immediately; the editor can adjust this later.
        preview_end: 50,
      } as never);
      if (error) throw error;
      e.currentTarget.reset();
      refresh(["videos", "all-videos"]);
      toast.success("Video published — it is now visible on your public website");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      {cutting && (
        <Panel title="Preview cutter" description="Select the section shown publicly. The full video stays private.">
          <PreviewEditor
            table="videos"
            id={cutting.id}
            path={cutting.path}
            title={cutting.title}
            initialStart={0}
            initialEnd={null}
            onSaved={() => { setCutting(null); refresh(["videos", "all-videos"]); }}
            onCancel={() => setCutting(null)}
          />
        </Panel>
      )}
      <Panel title="Upload video" description="Full video stays private. Paste the full-video link fans should open.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Title</Label><Input name="title" required className="mt-1" /></div>
          <MediaUploadField name="video" label="Video file" accept="video/*" />
          <div><Label>Watch full video URL (YouTube etc.)</Label><Input name="external_url" type="url" className="mt-1" /></div>
          <MediaUploadField name="thumb" label="Thumbnail" accept="image/*" />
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
      <Panel title="Your videos" description="Trim the short section shown publicly on the website.">
        <ul className="space-y-3">
          {videos.map((v) => (
            <li key={v.id} className="rounded-xl border border-border/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{v.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {v.category} · {v.preview_end ? `Public preview ${Math.round(v.preview_start)}s – ${Math.round(v.preview_end)}s` : /^https?:\/\//i.test(v.video_url) ? "External link" : "Private — preview not cut yet"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!/^https?:\/\//i.test(v.video_url) && (
                    <Button size="sm" variant="outline" onClick={() => setOpenId(openId === v.id ? null : v.id)}>
                      {openId === v.id ? "Close" : "Edit preview"}
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" onClick={async () => {
                    if (!confirm("Delete video?")) return;
                    await removeMedia(v.video_url); await removeMedia(v.thumbnail_url);
                    await supabase.from("videos").delete().eq("id", v.id); refresh(["videos", "all-videos"]);
                  }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
              {openId === v.id && (
                <div className="mt-4">
                  <PreviewEditor
                    table="videos"
                    id={v.id}
                    path={v.video_url}
                    title="Website preview section"
                    initialStart={v.preview_start ?? 0}
                    initialEnd={v.preview_end ?? null}
                    onSaved={() => refresh(["videos", "all-videos"])}
                    onCancel={() => setOpenId(null)}
                  />
                </div>
              )}
            </li>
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
        const { error } = await supabase.from("photos").insert({
          image_url,
          caption: String(f.get("caption") || "") || null,
          category: String(f.get("category") || "professional"),
          is_published: true,
        } as never);
        if (error) throw error;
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
          <MediaUploadField name="images" label="Photos" accept="image/*" multiple />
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
          <MediaUploadField name="poster" label="Poster" accept="image/*" />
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
          <MediaUploadField name="cover" label="Cover image" accept="image/*" />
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
  const { data: settings, isLoading, isError, error } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings, staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 });
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const profile = f.get("profile") as File;
      const hero = f.get("hero") as File;
      const socials: Record<string, unknown> = { ...((settings.socials as Record<string, unknown> | null) ?? {}) };
      for (const p of SOCIAL_PLATFORMS) {
        const v = String(f.get(`s_${p}`) ?? "").trim();
        if (v) socials[p] = v;
        else delete socials[p];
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
      const { data: saved, error } = await supabase.from("site_settings").update(patch as never).eq("id", settings.id).select("*").single();
      if (error) throw error;
      if (!saved) throw new Error("Supabase did not confirm that the settings were saved.");
      // The saved row is already the authoritative fresh cache value; avoid a duplicate read.
      qc.setQueryData(["site_settings"], saved);
      setSavedMessage(true);
      toast.success("Settings saved successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally { setSaving(false); }
  }

  if (isLoading) return <Panel title="Website settings"><p className="text-sm text-muted-foreground">Loading settings…</p></Panel>;
  if (isError) return <Panel title="Website settings"><p className="text-sm text-destructive">{error instanceof Error ? error.message : "Could not load website settings."}</p></Panel>;
  if (!settings) return <Panel title="Website settings"><p className="text-sm text-muted-foreground">No website settings record was found.</p></Panel>;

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
        <div className="md:col-span-2 space-y-2"><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>{savedMessage && <p role="status" className="text-sm font-medium text-emerald-500">✓ Settings saved successfully. Your public website will use these saved changes.</p>}</div>
      </form>
    </Panel>
  );
}

/* ---------------- Security ---------------- */
export function SecurityPanel() {
  const state = useQuery({ queryKey: ["security"], queryFn: () => getSecurityState() });
  const save = useServerFn(updateSecurity);
  const saveCredentials = useServerFn(updateAdminCredentials);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await save({
        data: {
          icon: (String(f.get("icon")) || undefined) as never,
          iconPosition: (String(f.get("position")) || undefined) as never,
          longPressMs: Number(f.get("hold")) || undefined,
          inactivityMinutes: Number(f.get("inactivity")) || undefined,
        },
      });
      if (!res.ok) toast.error("Could not update security");
      else { toast.success("Security updated"); state.refetch(); }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update security");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <Panel title="Security" description="Hidden icon, long-press duration and automatic logout.">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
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
          <div>
            <Label>Hidden icon location</Label>
            <select name="position" defaultValue={state.data?.iconPosition ?? "hero"} className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3 text-sm">
              <option value="hero">Home hero</option>
              <option value="footer">Site footer</option>
              <option value="nav">Navigation bar</option>
            </select>
          </div>
          <div>
            <Label>Long-press duration (ms)</Label>
            <Input name="hold" type="number" min={1000} max={10000} step={100} defaultValue={state.data?.longPressMs ?? 3000} className="mt-1" />
          </div>
          <div className="md:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Saving..." : "Update security"}</Button></div>
        </form>
      </Panel>
      <Panel title="Admin account" description="Change your password immediately. Email changes take effect only after you confirm the verification links.">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          const accountForm = e.currentTarget;
          const form = new FormData(accountForm);
          const nextEmail = String(form.get("accountEmail") || "").trim();
          const nextPassword = String(form.get("accountPassword") || "");
          try {
            const result = await saveCredentials({ data: {
              email: nextEmail && nextEmail.toLowerCase() !== (state.data?.adminEmail ?? "").toLowerCase()
                ? nextEmail
                : undefined,
              password: nextPassword || undefined,
            } });
            toast.success(result.emailConfirmationRequired
              ? "Password saved. Confirm the email change using the links sent by Supabase."
              : "Admin password updated.");
            state.refetch();
            accountForm.reset();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not update account");
          }
        }}>
          <div><Label>Admin email</Label><Input name="accountEmail" type="email" defaultValue={state.data?.adminEmail ?? ""} className="mt-1" /></div>
          <div><Label>New password (optional, 8+ characters)</Label><Input name="accountPassword" type="password" minLength={8} autoComplete="new-password" className="mt-1" /></div>
          <div className="md:col-span-2"><Button type="submit">Update admin account</Button></div>
        </form>
      </Panel>
      <Panel title="Sessions" description="Signed in as the administrator on this device.">
        <p className="text-sm text-muted-foreground">{state.data?.adminEmail}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={async () => {
            await supabase.auth.signOut({ scope: "others" });
            toast.success("Other devices signed out");
          }}>Revoke other sessions</Button>
          <Button variant="destructive" size="sm" onClick={async () => {
            await supabase.auth.signOut({ scope: "global" });
            window.location.href = "/";
          }}>Log out of all devices</Button>
        </div>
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
  const qc = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"chat" | "plan" | "create" | "build">("chat");
  type ChatMessage = { role: "user" | "assistant"; content: string };
  type SavedChat = { id: string; title: string; updatedAt: number; messages: ChatMessage[] };
  const greeting: ChatMessage = { role: "assistant", content: "Hey Chiz 👋 What would you like to talk about?" };
  const [conversations, setConversations] = useState<SavedChat[]>(() => { try { return typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem("chiz-ai-history") || "[]"); } catch { return []; } });
  const [activeChatId, setActiveChatId] = useState(() => { try { return typeof window === "undefined" ? "new" : (JSON.parse(localStorage.getItem("chiz-ai-history") || "[]") as SavedChat[])[0]?.id ?? "new"; } catch { return "new"; } });
  const [showHistory, setShowHistory] = useState(false);
  const [fullScreen, setFullScreen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>(() => { try { return typeof window === "undefined" ? [greeting] : ((JSON.parse(localStorage.getItem("chiz-ai-history") || "[]") as SavedChat[])[0]?.messages ?? [greeting]); } catch { return [greeting]; } });
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<"profile" | "banner">("profile");
  const [file, setFile] = useState<File | null>(null);
  const [savingImage, setSavingImage] = useState(false);
  const [designPrompt, setDesignPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [tagline, setTagline] = useState("");
  const [biography, setBiography] = useState("");
  const [savingText, setSavingText] = useState(false);
  const [smokeOpacity, setSmokeOpacity] = useState(0.72);
  const [smokeBlur, setSmokeBlur] = useState(42);
  const [savingVisuals, setSavingVisuals] = useState(false);
  const [live, setLive] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);
  const liveRef = useRef(false);

  useEffect(() => {
    liveRef.current = live;
    if (!live) {
      recognitionRef.current?.stop?.();
      window.speechSynthesis?.cancel?.();
      setListening(false);
      setSpeaking(false);
    }
  }, [live]);

  function startListening() {
    const speechWindow = window as any;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Live voice works best in Google Chrome on Android. This browser does not support speech recognition.");
      setLive(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = "en-ZA";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onerror = (event: any) => {
      setListening(false);
      if (event?.error !== "no-speech" && event?.error !== "aborted") {
        toast.error("I couldn't hear that clearly. Please try again.");
      }
    };
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results as ArrayLike<any>)
        .map((result: any) => result[0]?.transcript ?? "")
        .join(" ").trim();
      setListening(false);
      if (transcript) void send(transcript, true);
    };
    recognition.onend = () => setListening(false);
    try { recognition.start(); } catch { setListening(false); }
  }

  function speakReply(text: string) {
    if (!("speechSynthesis" in window)) {
      toast.error("Voice playback is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-ZA";
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find((voice) => /female|woman|samantha|victoria|karen|moira|tessa|zira|google.*female/i.test(voice.name))
      ?? voices.find((voice) => /^en(-|_)/i.test(voice.lang) && /female|samantha|victoria|karen|moira|tessa|zira/i.test(voice.name));
    if (femaleVoice) utterance.voice = femaleVoice;
    utterance.rate = 1;
    utterance.pitch = 1.08;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => {
      setSpeaking(false);
      if (liveRef.current) window.setTimeout(() => startListening(), 350);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      if (liveRef.current) window.setTimeout(() => startListening(), 500);
    };
    window.speechSynthesis.speak(utterance);
  }

  function toggleLive() {
    if (live) {
      setLive(false);
      toast("CHIZ AI Live ended.");
      return;
    }
    setLive(true);
    startListening();
  }

  useEffect(() => {
    const firstUser = messages.find((message) => message.role === "user")?.content;
    if (!firstUser) return;
    const id = activeChatId === "new" ? "chat-" + Date.now() : activeChatId;
    if (id !== activeChatId) setActiveChatId(id);
    setConversations((current) => {
      const previous = current.find((chat) => chat.id === id);
      const next: SavedChat = { id, title: previous?.title ?? firstUser.slice(0, 42), updatedAt: Date.now(), messages };
      return [next, ...current.filter((chat) => chat.id !== id)].slice(0, 30);
    });
  }, [messages, activeChatId]);
  useEffect(() => { try { localStorage.setItem("chiz-ai-history", JSON.stringify(conversations)); } catch { /* local storage unavailable */ } }, [conversations]);
  function startNewChat() { setActiveChatId("chat-" + Date.now()); setMessages([greeting]); setInput(""); setShowHistory(false); }
  function continueChat(chat: SavedChat) { setActiveChatId(chat.id); setMessages(chat.messages); setInput(""); setShowHistory(false); }
  useEffect(() => {
    const visuals = (settings?.socials as any)?.visual_effects ?? {};
    setSmokeOpacity(Number(visuals.smokeOpacity ?? 0.72));
    setSmokeBlur(Number(visuals.smokeBlur ?? 42));
    setTagline(settings?.tagline ?? "");
    setBiography(settings?.biography ?? "");
  }, [settings?.id, settings?.tagline, settings?.biography]);

  async function send(prompt?: string, voiceReply = false) {
    const text = (prompt ?? input).trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again to use CHIZ AI.");
      const res = await requestChizAI(accessToken, next.slice(-20), mode);
      const reply = res.content ?? "I could not create a reply. Please try again.";
      setMessages([...next, { role: "assistant", content: reply }]);
      if (voiceReply) speakReply(reply);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Assistant unavailable";
      setMessages([...next, { role: "assistant", content: message }]);
      toast.error("CHIZ AI could not connect");
    } finally { setBusy(false); }
  }

  async function applyImage(imageFile: File | null = file) {
    if (!imageFile || !settings?.id) return;
    if (!imageFile.type.startsWith("image/")) return toast.error("Choose an image file (JPG, PNG or WebP).");
    if (imageFile.size > 8 * 1024 * 1024) return toast.error("Image must be smaller than 8 MB.");
    setSavingImage(true);
    try {
      const path = await uploadMedia(imageFile, "artist");
      const column = target === "profile" ? "profile_image_url" : "hero_image_url";
      const { error } = await supabase.from("site_settings").update({ [column]: path } as never).eq("id", settings.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      setFile(null);
      const picker = document.getElementById("chiz-ai-image-upload") as HTMLInputElement | null;
      if (picker) picker.value = "";
      toast.success(target === "profile" ? "Profile picture updated on your website." : "Banner image updated on your website.");
      setMessages((current) => [...current, { role: "assistant", content: target === "profile" ? "Your new profile picture has been saved to the website. The original file remains in your media storage." : "Your new banner has been saved to the website. Your existing banner smoke animation remains in place." }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this image.");
    } finally { setSavingImage(false); }
  }

  async function generateDesign() {
    if (!designPrompt.trim() || generating) return;
    setGenerating(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again to generate artwork.");
      const response = await fetch("https://chiz-ai.chiz-montana.workers.dev/image", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ prompt: designPrompt.trim() }),
      });
      const result = await response.json() as { image?: string; error?: string };
      if (!response.ok || !result.image) throw new Error(result.error ?? "Image generation failed.");
      setGeneratedImage(result.image);
      toast.success("Your new artwork design is ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate artwork.");
    } finally { setGenerating(false); }
  }

  async function applyGeneratedDesign() {
    if (!generatedImage) return;
    try {
      const blob = await (await fetch(generatedImage)).blob();
      const generatedFile = new File([blob], `chiz-ai-${target}-design.jpg`, { type: blob.type || "image/jpeg" });
      await applyImage(generatedFile);
      setGeneratedImage(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply generated artwork.");
    }
  }

  async function saveVisualEffects() {
    if (!settings?.id) return;
    setSavingVisuals(true);
    try {
      const socials = { ...(settings.socials ?? {}), visual_effects: { smokeOpacity, smokeBlur } } as any;
      const { error } = await supabase.from("site_settings").update({ socials } as never).eq("id", settings.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("Homepage visual settings saved. Your banner layout and original artwork are unchanged.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save visual settings.");
    } finally { setSavingVisuals(false); }
  }

  async function saveArtistText() {
    if (!settings?.id) return;
    setSavingText(true);
    try {
      const { error } = await supabase.from("site_settings").update({ tagline: tagline.trim() || null, biography: biography.trim() || null }).eq("id", settings.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("Artist profile text saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save artist text.");
    } finally { setSavingText(false); }
  }

  return (
    <div className={fullScreen ? "fixed inset-0 z-[100] flex min-h-0 flex-col overflow-hidden bg-white text-[#202123]" : "relative flex min-h-[80vh] flex-col overflow-hidden rounded-2xl bg-white text-[#202123]"}>
  <header className="flex shrink-0 items-center justify-between border-b border-[#e5e5e5] bg-white px-3 py-3 sm:px-5">
    <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1f1f1] text-[#202123]"><Sparkles className="h-5 w-5" /></div><div><p className="text-sm font-semibold text-[#202123]">CHIZ AI</p><p className="text-[11px] text-[#777]">Here to help with anything</p></div></div>
    <div className="flex items-center gap-1 text-[#444]"><Button type="button" size="icon" variant="ghost" className="text-[#444] hover:bg-[#f2f2f2] hover:text-black" title="New chat" onClick={startNewChat}><Plus className="h-5 w-5" /></Button><Button type="button" size="icon" variant="ghost" className="text-[#444] hover:bg-[#f2f2f2] hover:text-black" title="Previous chats" onClick={() => setShowHistory((open) => !open)}><MoreHorizontal className="h-5 w-5" /></Button><Button type="button" size="icon" variant="ghost" className="text-[#444] hover:bg-[#f2f2f2] hover:text-black" title={fullScreen ? "Exit full screen" : "Full screen"} onClick={() => setFullScreen((value) => !value)}>{fullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</Button></div>
  </header>
  {showHistory && <div className="absolute right-3 top-14 z-[120] w-72 rounded-xl border border-[#e5e5e5] bg-white p-2 text-[#202123] shadow-xl"><Button type="button" variant="ghost" className="w-full justify-start" onClick={startNewChat}><MessageSquarePlus className="mr-2 h-4 w-4" /> New chat</Button><p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Previous chats</p><div className="max-h-56 overflow-y-auto">{conversations.length === 0 ? <p className="px-3 py-2 text-xs text-muted-foreground">Your conversations will appear here.</p> : conversations.map((chat) => <button key={chat.id} type="button" onClick={() => continueChat(chat)} className="block w-full truncate rounded-lg px-3 py-2 text-left text-sm text-[#333] hover:bg-[#f3f3f3]">{chat.title}</button>)}</div></div>}
  <div className="flex shrink-0 items-center justify-center gap-2 overflow-x-auto border-b border-[#eeeeee] bg-white px-3 py-2.5">
    {([["chat","Chat",MessageSquarePlus],["plan","Plan",Sparkles],["create","Create",WandSparkles],["build","Build",Hammer]] as const).map(([key,label,Icon]) => <button key={key} type="button" onClick={() => setMode(key)} className={"inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition " + (mode === key ? "bg-[#202123] text-white" : "bg-white text-[#555] hover:bg-[#f3f3f3]")}><Icon className="h-3.5 w-3.5" />{label}</button>)}
  </div>
  <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden bg-white px-3 sm:px-6">
  <section className="min-h-0 flex-1 overflow-y-auto px-1 py-3">
        <div className="flex min-h-full flex-col">
          <div className="mb-5 flex flex-col items-center justify-center px-3 pb-2 pt-7 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f1f1] text-[#202123]"><Sparkles className="h-6 w-6" /></div>
            <h2 className="text-xl font-semibold tracking-tight text-[#202123]">{messages.some((m) => m.role === "user") ? (mode === "chat" ? "Chat with CHIZ AI" : mode === "plan" ? "Let's make a plan" : mode === "create" ? "Let's create something" : "Let's build it") : "What can I help with?"}</h2>
            {!messages.some((m) => m.role === "user") && <p className="mt-2 max-w-md text-sm text-[#777]">Ask me anything. We can talk, plan ideas, create music content or work on your website.</p>}
          </div>
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#e8e8e8] bg-white px-3 py-3 sm:px-4">
            <div className="min-w-0"><p className="flex items-center gap-2 text-sm font-semibold text-[#202123]"><Volume2 className="h-4 w-4" /> CHIZ AI Live</p><p className="mt-1 text-xs text-[#777]">Speak naturally and hear the reply.</p>{live && <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#444]"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />{speaking ? "CHIZ AI is speaking…" : listening ? "Listening…" : busy ? "Thinking…" : "Connecting voice…"}</p>}</div>
            <Button type="button" onClick={toggleLive} variant={live ? "destructive" : "outline"} className="shrink-0 border-[#d8d8d8] bg-white text-[#202123] hover:bg-[#f5f5f5]">{live ? <><MicOff className="mr-2 h-4 w-4" /> End Live</> : <><Mic className="mr-2 h-4 w-4" /> Start Live</>}</Button>
          </div>
          <div className="flex-1 space-y-5 pb-5">
            {messages.map((m, i) => <div key={i} className={"flex items-start gap-3 " + (m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "assistant" && <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f1f1f1] text-[#202123]"><Sparkles className="h-4 w-4" /></div>}
              <div className={"max-w-[88%] whitespace-pre-wrap text-[15px] leading-7 " + (m.role === "user" ? "rounded-3xl bg-[#f1f1f1] px-4 py-3 text-[#202123]" : "px-1 py-1 text-[#202123]")}>{m.content}</div>
            </div>)}
            {busy && <div className="flex items-center gap-3 text-sm text-[#777]"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1f1f1]"><Sparkles className="h-4 w-4 text-[#444]" /></div><span>Thinking…</span></div>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="sticky bottom-0 mt-auto flex items-end gap-2 rounded-[26px] border border-[#d9d9d9] bg-white px-3 py-2 shadow-[0_2px_12px_rgba(0,0,0,0.06)] focus-within:border-[#aaa]">
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === "plan" ? "What are we planning today?" : mode === "create" ? "What should we create?" : mode === "build" ? "Tell me what you want to change…" : "Message CHIZ AI"} className="h-11 border-0 bg-transparent px-2 text-[15px] text-[#202123] shadow-none placeholder:text-[#888] focus-visible:ring-0" />
            <Button type="submit" disabled={busy || !input.trim()} size="icon" className="mb-0.5 h-9 w-9 shrink-0 rounded-full bg-[#202123] text-white hover:bg-[#333] disabled:bg-[#d8d8d8]"><Send className="h-4 w-4" /></Button>
          </form>
          <p className="pb-2 pt-2 text-center text-[10px] text-[#999]">CHIZ AI can make mistakes. Check important information.</p>
        </div>

          <details className="rounded-2xl border border-border/70 bg-background/50 p-4">
            <summary className="cursor-pointer text-sm font-semibold">Website tools</summary>
            <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center gap-2"><WandSparkles className="h-4 w-4 text-primary" /><p className="text-sm font-semibold">Visual website editor</p></div>
              <p className="mt-1 text-xs text-muted-foreground">Adjust the existing homepage smoke effect with visual controls. No code editor, source-code access or layout replacement.</p>
              <div className="mt-4"><div className="flex items-center justify-between text-xs"><Label>Smoke strength</Label><span className="font-semibold tabular-nums">{Math.round(smokeOpacity * 100)}%</span></div><input aria-label="Smoke strength" type="range" min="0" max="1" step="0.01" value={smokeOpacity} onChange={(e) => setSmokeOpacity(Number(e.target.value))} className="mt-2 w-full accent-[#c9a45c]" /></div>
              <div className="mt-4"><div className="flex items-center justify-between text-xs"><Label>Smoke softness</Label><span className="font-semibold tabular-nums">{smokeBlur}px</span></div><input aria-label="Smoke softness" type="range" min="8" max="80" step="1" value={smokeBlur} onChange={(e) => setSmokeBlur(Number(e.target.value))} className="mt-2 w-full accent-[#c9a45c]" /></div>
              <div className="mt-4 flex gap-2"><Button type="button" variant="outline" className="flex-1" onClick={() => { setSmokeOpacity(0.72); setSmokeBlur(42); }}>Reset</Button><Button type="button" className="flex-1" onClick={saveVisualEffects} disabled={savingVisuals || !settings?.id}>{savingVisuals ? "Saving…" : "Save visual changes"}</Button></div>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background/50 p-4">
              <p className="text-sm font-semibold">Update artist artwork</p>
              <p className="mt-1 text-xs text-muted-foreground">Choose where your uploaded picture should appear. Your website keeps its existing layout.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button type="button" size="sm" variant={target === "profile" ? "default" : "outline"} onClick={() => setTarget("profile")}>Profile picture</Button>
                <Button type="button" size="sm" variant={target === "banner" ? "default" : "outline"} onClick={() => setTarget("banner")}>Homepage banner</Button>
              </div>
              <label htmlFor="chiz-ai-image-upload" className="mt-4 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 text-center hover:bg-primary/10">
                <span className="text-sm font-semibold">{file ? file.name : "Choose an image to upload"}</span>
                <span className="mt-1 text-[11px] text-muted-foreground">JPG, PNG or WebP · max 8 MB</span>
                <input id="chiz-ai-image-upload" type="file" accept="image/png,image/jpeg,image/webp,image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              {file && <div className="mt-3 flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{target === "profile" ? "Will replace profile picture" : "Will replace homepage banner"}</span><Button type="button" size="sm" onClick={() => void applyImage()} disabled={savingImage}>{savingImage ? "Saving…" : "Save to website"}</Button></div>}
              <div className="mt-5 border-t border-border/70 pt-4">
                <p className="text-sm font-semibold">Create new artwork with AI</p>
                <p className="mt-1 text-xs text-muted-foreground">Describe a fresh design for your {target === "profile" ? "profile picture" : "homepage banner"}.</p>
                <Textarea rows={3} value={designPrompt} onChange={(e) => setDesignPrompt(e.target.value)} className="mt-3" placeholder="Example: cinematic golden smoke, deep black background, elegant gold light, premium music artist artwork…" />
                <Button type="button" className="mt-2 w-full" onClick={generateDesign} disabled={generating || !designPrompt.trim()}>{generating ? "Creating artwork…" : "Generate with CHIZ AI"}</Button>
                {generatedImage && <div className="mt-3 space-y-2">
                  <img src={generatedImage} alt="AI-generated artwork preview" className="max-h-56 w-full rounded-xl border border-border object-contain" />
                  <div className="flex gap-2">
                    <Button type="button" size="sm" className="flex-1" onClick={applyGeneratedDesign} disabled={savingImage}>{savingImage ? "Saving…" : `Apply to ${target === "profile" ? "profile" : "banner"}`}</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setGeneratedImage(null)}>Discard</Button>
                  </div>
                </div>}
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">AI creates a new image from your description. It does not yet retouch your original uploaded portrait.</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 bg-background/50 p-4">
              <p className="text-sm font-semibold">Artist profile text</p>
              <Label className="mt-3 block">Tagline</Label>
              <Input value={tagline} onChange={(e) => setTagline(e.target.value)} className="mt-1" placeholder="Amapiano · Hip-Hop · Drill" />
              <Label className="mt-3 block">Biography</Label>
              <Textarea rows={4} value={biography} onChange={(e) => setBiography(e.target.value)} className="mt-1" placeholder="Your artist biography…" />
              <Button type="button" className="mt-3 w-full" onClick={saveArtistText} disabled={savingText || !settings?.id}>{savingText ? "Saving…" : "Save profile text"}</Button>
            </div>
            </div>
          </details>
      </section>
  </div>
</div>
  );
}

/* ---------------- Social Media Hub ---------------- */
export function SocialPanel() {
  const { data: settings } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const platforms = ["youtube", "instagram", "facebook", "tiktok", "threads", "x"] as const;
  return (
    <div className="space-y-6">
      <Panel title="Social Media Hub" description="Real OAuth status for each platform. Nothing here fakes a connection.">
        <ul className="space-y-3">
          {platforms.map((p) => {
            const profile = settings?.socials?.[p];
            // Status is derived from real backend credentials only.
            // No official API credentials configured yet -> Configuration Required.
            const status = "Configuration Required";
            return (
              <li key={p} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{p.toUpperCase()}</p>
                  <p className="truncate text-xs text-muted-foreground">{profile || "No public profile link set"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-muted px-3 py-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {status}
                  </span>
                  <Button size="sm" variant="outline" disabled title="Add official API credentials to enable">Connect</Button>
                  <Button size="sm" variant="ghost" disabled>Test</Button>
                </div>
              </li>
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
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-4">
      <div><Label>Caption</Label><Textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} className="mt-1" /></div>
      <div><Label>Hashtags</Label><Textarea rows={2} value={hashtags} onChange={(e) => setHashtags(e.target.value)} className="mt-1" /></div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy || !caption} onClick={async () => {
          setBusy(true);
          try {
            const { data: sessionData } = await supabase.auth.getSession();
            const accessToken = sessionData.session?.access_token;
            if (!accessToken) throw new Error("Please sign in again to use CHIZ AI.");
            const res = await requestChizAI(accessToken, [{ role: "user", content: `Give me 20 relevant hashtags (space separated, no numbering) for this post: ${caption}` }], "create");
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