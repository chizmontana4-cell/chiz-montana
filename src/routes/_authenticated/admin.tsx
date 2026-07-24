import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, removeMedia } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { LogOut, Music, Trash2, Upload, Video as VideoIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard — Chiz Montana" },
      { name: "description", content: "Admin dashboard for Chiz Montana." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Track = { id: string; title: string; description: string | null; audio_url: string; cover_url: string | null };
type Video = { id: string; title: string; description: string | null; video_url: string; thumbnail_url: string | null };

function AdminPage() {
  const navigate = useNavigate();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);

  async function refresh() {
    const [{ data: t }, { data: v }] = await Promise.all([
      supabase.from("tracks").select("*").order("created_at", { ascending: false }),
      supabase.from("videos").select("*").order("created_at", { ascending: false }),
    ]);
    setTracks((t as Track[]) ?? []);
    setVideos((v as Video[]) ?? []);
  }
  useEffect(() => { refresh(); }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="display text-xl tracking-widest text-primary text-glow">CHIZ MONTANA</Link>
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-widest text-muted-foreground hidden sm:inline">Dashboard</span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="display text-4xl text-foreground mb-8">Admin Dashboard</h1>

        <Tabs defaultValue="music">
          <TabsList>
            <TabsTrigger value="music"><Music className="h-4 w-4 mr-2" />Music</TabsTrigger>
            <TabsTrigger value="videos"><VideoIcon className="h-4 w-4 mr-2" />Videos</TabsTrigger>
          </TabsList>

          <TabsContent value="music" className="mt-6 space-y-8">
            <TrackUpload onDone={refresh} />
            <TrackList tracks={tracks} onChange={refresh} />
          </TabsContent>

          <TabsContent value="videos" className="mt-6 space-y-8">
            <VideoUpload onDone={refresh} />
            <VideoList videos={videos} onChange={refresh} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-card border border-border rounded-lg p-6">{children}</div>;
}

function TrackUpload({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audio, setAudio] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!audio) { toast.error("Please choose an audio file"); return; }
    setBusy(true);
    try {
      const audio_url = await uploadMedia(audio, "audio");
      const cover_url = cover ? await uploadMedia(cover, "covers") : null;
      const { error } = await supabase.from("tracks").insert({ title, description: description || null, audio_url, cover_url });
      if (error) throw error;
      toast.success("Track uploaded");
      setTitle(""); setDescription(""); setAudio(null); setCover(null);
      (e.target as HTMLFormElement).reset();
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <h2 className="display text-2xl text-foreground mb-4 flex items-center gap-2"><Upload className="h-5 w-5 text-primary" /> Upload Track</h2>
      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Label htmlFor="t-title">Title</Label>
          <Input id="t-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="t-desc">Description (optional)</Label>
          <Textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="t-audio">Audio file</Label>
          <Input id="t-audio" type="file" accept="audio/*" required onChange={(e) => setAudio(e.target.files?.[0] ?? null)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="t-cover">Cover art (optional)</Label>
          <Input id="t-cover" type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} className="mt-1" />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" disabled={busy} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {busy ? "Uploading..." : "Publish Track"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TrackList({ tracks, onChange }: { tracks: Track[]; onChange: () => void }) {
  async function remove(t: Track) {
    if (!confirm(`Delete "${t.title}"?`)) return;
    await removeMedia(t.audio_url);
    await removeMedia(t.cover_url);
    const { error } = await supabase.from("tracks").delete().eq("id", t.id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); onChange(); }
  }
  if (tracks.length === 0) return <Card><p className="text-muted-foreground text-center py-6">No tracks yet.</p></Card>;
  return (
    <Card>
      <h3 className="display text-xl text-foreground mb-4">Your Tracks</h3>
      <ul className="divide-y divide-border">
        {tracks.map((t) => (
          <li key={t.id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium truncate">{t.title}</p>
              {t.description && <p className="text-sm text-muted-foreground truncate">{t.description}</p>}
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(t)} aria-label="Delete">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function VideoUpload({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!video) { toast.error("Please choose a video file"); return; }
    setBusy(true);
    try {
      const video_url = await uploadMedia(video, "videos");
      const thumbnail_url = thumb ? await uploadMedia(thumb, "thumbnails") : null;
      const { error } = await supabase.from("videos").insert({ title, description: description || null, video_url, thumbnail_url });
      if (error) throw error;
      toast.success("Video uploaded");
      setTitle(""); setDescription(""); setVideo(null); setThumb(null);
      (e.target as HTMLFormElement).reset();
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <h2 className="display text-2xl text-foreground mb-4 flex items-center gap-2"><Upload className="h-5 w-5 text-primary" /> Upload Video</h2>
      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Label htmlFor="v-title">Title</Label>
          <Input id="v-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="v-desc">Description (optional)</Label>
          <Textarea id="v-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="v-file">Video file</Label>
          <Input id="v-file" type="file" accept="video/*" required onChange={(e) => setVideo(e.target.files?.[0] ?? null)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="v-thumb">Thumbnail (optional)</Label>
          <Input id="v-thumb" type="file" accept="image/*" onChange={(e) => setThumb(e.target.files?.[0] ?? null)} className="mt-1" />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" disabled={busy} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {busy ? "Uploading..." : "Publish Video"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function VideoList({ videos, onChange }: { videos: Video[]; onChange: () => void }) {
  async function remove(v: Video) {
    if (!confirm(`Delete "${v.title}"?`)) return;
    await removeMedia(v.video_url);
    await removeMedia(v.thumbnail_url);
    const { error } = await supabase.from("videos").delete().eq("id", v.id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted"); onChange(); }
  }
  if (videos.length === 0) return <Card><p className="text-muted-foreground text-center py-6">No videos yet.</p></Card>;
  return (
    <Card>
      <h3 className="display text-xl text-foreground mb-4">Your Videos</h3>
      <ul className="divide-y divide-border">
        {videos.map((v) => (
          <li key={v.id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium truncate">{v.title}</p>
              {v.description && <p className="text-sm text-muted-foreground truncate">{v.description}</p>}
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(v)} aria-label="Delete">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}