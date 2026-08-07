import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Music, Video, Image as ImageIcon, CalendarDays, Newspaper,
  MessageSquare, Share2, Sparkles, Settings as SettingsIcon, Shield, LogOut, Menu, Disc3,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getSecurityState } from "@/lib/ghost.functions";
import {
  OverviewPanel, MusicPanel, VideoPanel, GalleryPanel, EventsPanel, NewsPanel,
  MessagesPanel, SettingsPanel, SecurityPanel, AIPanel, SocialPanel, ReleasePanel, useInactivityLogout,
} from "@/components/studio/panels";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/studio")({
  head: () => ({ meta: [{ title: "Studio" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Studio,
});

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "music", label: "Release Center", icon: Music },
  { id: "videos", label: "Video Manager", icon: Video },
  { id: "releases", label: "Release Manager", icon: Disc3 },
  { id: "gallery", label: "Gallery Manager", icon: ImageIcon },
  { id: "events", label: "Events Manager", icon: CalendarDays },
  { id: "news", label: "News & Posts", icon: Newspaper },
  { id: "messages", label: "Fan Messages", icon: MessageSquare },
  { id: "social", label: "Social Hub", icon: Share2 },
  { id: "ai", label: "AI Assistant", icon: Sparkles },
  { id: "settings", label: "Settings", icon: SettingsIcon },
  { id: "security", label: "Security", icon: Shield },
] as const;

function Studio() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof NAV)[number]["id"]>("dashboard");
  const [open, setOpen] = useState(false);
  const { data: security } = useQuery({ queryKey: ["security"], queryFn: () => getSecurityState() });

  const signOut = useCallback(async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }, [qc, navigate]);

  useInactivityLogout(security?.inactivityMinutes ?? 20, signOut);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
              <Menu className="h-5 w-5" />
            </button>
            <span className="display tracking-[0.28em] text-gold">CM STUDIO</span>
          </div>
          <button onClick={signOut} className="flex items-center gap-2 rounded-full border border-border/70 px-4 py-2 text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
            <LogOut className="h-4 w-4" /> Exit
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        <aside className={cn(
          "fixed inset-y-16 left-0 z-30 w-64 overflow-y-auto border-r border-border/60 bg-background/95 p-4 backdrop-blur-xl transition-transform lg:static lg:block lg:w-60 lg:translate-x-0 lg:border-0 lg:bg-transparent lg:p-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}>
          <nav className="space-y-1">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => { setTab(n.id); setOpen(false); }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                  tab === n.id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
                )}>
                <n.icon className="h-4 w-4" /> {n.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          {tab === "dashboard" && <OverviewPanel />}
          {tab === "music" && <MusicPanel />}
          {tab === "videos" && <VideoPanel />}
          {tab === "releases" && <ReleasePanel />}
          {tab === "gallery" && <GalleryPanel />}
          {tab === "events" && <EventsPanel />}
          {tab === "news" && <NewsPanel />}
          {tab === "messages" && <MessagesPanel />}
          {tab === "social" && <SocialPanel />}
          {tab === "ai" && <AIPanel />}
          {tab === "settings" && <SettingsPanel />}
          {tab === "security" && <SecurityPanel />}
        </main>
      </div>
    </div>
  );
}