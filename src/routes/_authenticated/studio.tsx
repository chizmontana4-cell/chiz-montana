import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Music, Video, Image as ImageIcon, CalendarDays, Newspaper,
  MessageSquare, Share2, Sparkles, Settings as SettingsIcon, Shield, LogOut,
  Menu, Disc3, Palette, LayoutTemplate, Library, ChevronLeft, ChevronRight,
  Command, ExternalLink,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getSecurityState } from "@/lib/ghost.functions";
import {
  OverviewPanel, MusicPanel, VideoPanel, GalleryPanel, EventsPanel, NewsPanel,
  MessagesPanel, SettingsPanel, SecurityPanel, AIPanel, SocialPanel, ReleasePanel, useInactivityLogout,
} from "@/components/studio/panels";
import { StudioDesignerPanel, StudioTemplatesPanel, StudioMediaPanel } from "@/components/studio/workspace";
import { StudioBuilderPanel } from "@/components/studio/visual-builder";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/studio")({
  head: () => ({ meta: [{ title: "CM Studio — Control Center" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Studio,
});

const NAV: { group: string; items: { id: string; label: string; icon: LucideIcon; accent?: boolean }[] }[] = [
  { group: "Workspace", items: [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "designer", label: "Website Designer", icon: Palette },
    { id: "builder", label: "Visual Website Builder", icon: Palette, accent: true },
    { id: "templates", label: "Templates", icon: LayoutTemplate },
    { id: "media", label: "Media Library", icon: Library },
    { id: "ai", label: "CHIZ AI", icon: Sparkles, accent: true },
  ]},
  { group: "Content management", items: [
    { id: "music", label: "Release Center", icon: Music },
    { id: "releases", label: "Release Manager", icon: Disc3 },
    { id: "videos", label: "Video Manager", icon: Video },
    { id: "gallery", label: "Gallery Manager", icon: ImageIcon },
    { id: "events", label: "Events Manager", icon: CalendarDays },
    { id: "news", label: "News & Posts", icon: Newspaper },
  ]},
  { group: "Audience & settings", items: [
    { id: "messages", label: "Fan Messages", icon: MessageSquare },
    { id: "social", label: "Social Hub", icon: Share2 },
    { id: "settings", label: "Website Settings", icon: SettingsIcon },
    { id: "security", label: "Security", icon: Shield },
  ]},
] as const;

function Studio() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<string>("dashboard");
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { data: security } = useQuery({ queryKey: ["security"], queryFn: () => getSecurityState() });
  const signOut = useCallback(async () => {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }, [qc, navigate]);
  useInactivityLogout(security?.inactivityMinutes ?? 20, signOut);
  const current = NAV.flatMap(g=>g.items).find(n=>n.id===tab);
  const panels: Record<string, ReactNode> = {
    dashboard: <OverviewPanel />, designer: <StudioDesignerPanel />, builder: <StudioBuilderPanel />, templates: <StudioTemplatesPanel onOpenDesigner={() => setTab("designer")} />,
    media: <StudioMediaPanel />, ai: <AIPanel />, music: <MusicPanel />, releases: <ReleasePanel />,
    videos: <VideoPanel />, gallery: <GalleryPanel />, events: <EventsPanel />, news: <NewsPanel />,
    messages: <MessagesPanel />, social: <SocialPanel />, settings: <SettingsPanel />, security: <SecurityPanel />,
  };
  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <header className="sticky top-0 z-50 border-b border-white/[.08] bg-[#090909]/90 backdrop-blur-2xl">
        <div className="flex h-[68px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/70 lg:hidden" onClick={()=>setOpen(v=>!v)} aria-label="Toggle navigation"><Menu className="h-5 w-5"/></button>
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-[#c9a45c]/40 bg-[#c9a45c]/10 text-[10px] font-black tracking-tight text-[#d8b76f]">CM</div>
            <div><p className="text-[12px] font-black tracking-[.24em] text-[#e0bd72]">CM STUDIO</p><p className="hidden text-[9px] uppercase tracking-[.2em] text-white/35 sm:block">Artist control center</p></div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-4 py-2 text-[10px] text-white/40 md:flex"><Command className="h-3 w-3"/> Your creative workspace</div>
          <div className="flex items-center gap-2"><a href="/" target="_blank" rel="noreferrer" className="hidden items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-white/60 transition hover:border-[#c9a45c]/50 hover:text-[#e0bd72] sm:flex">View website <ExternalLink className="h-3 w-3"/></a><button onClick={signOut} className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-white/55 transition hover:border-red-400/40 hover:text-red-300"><LogOut className="h-3.5 w-3.5"/> Exit</button></div>
        </div>
      </header>
      <div className="flex min-h-[calc(100vh-68px)]">
        <aside className={cn("fixed inset-y-[68px] left-0 z-40 flex w-[278px] flex-col border-r border-white/[.07] bg-[#0b0b0b] transition-all lg:sticky lg:top-[68px] lg:h-[calc(100vh-68px)]",open?"translate-x-0":"-translate-x-full lg:translate-x-0",collapsed?"lg:w-[82px]":"lg:w-[278px]")}>
          <div className="flex items-center justify-between border-b border-white/[.06] px-4 py-4"><div className={cn("min-w-0",collapsed&&"lg:hidden")}><p className="text-[9px] font-bold uppercase tracking-[.24em] text-white/35">Main menu</p><p className="mt-1 text-xs font-semibold text-white/75">Manage your world</p></div><button onClick={()=>setCollapsed(v=>!v)} className="hidden h-8 w-8 place-items-center rounded-lg text-white/35 hover:bg-white/5 hover:text-white lg:grid" aria-label="Collapse sidebar">{collapsed?<ChevronRight className="h-4 w-4"/>:<ChevronLeft className="h-4 w-4"/>}</button></div>
          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {NAV.map(group=><div key={group.group}><p className={cn("mb-2 px-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/25",collapsed&&"lg:hidden")}>{group.group}</p><div className="space-y-1">{group.items.map(item=><button key={item.id} title={collapsed?item.label:undefined} onClick={()=>{setTab(item.id);setOpen(false)}} className={cn("group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[12px] font-medium transition-all",tab===item.id?"border border-[#c9a45c]/20 bg-[#c9a45c]/[.10] text-[#e4c47e] shadow-[inset_2px_0_0_#c9a45c]":"text-white/48 hover:bg-white/[.045] hover:text-white/85",collapsed&&"lg:justify-center lg:px-0")}><item.icon className={cn("h-[17px] w-[17px] shrink-0",item.id==="designer"||item.id==="ai" ? "text-[#c9a45c]" : "",tab===item.id&&"text-[#e4c47e]")}/><span className={cn("truncate",collapsed&&"lg:hidden")}>{item.label}</span>{item.id==="ai"&&<span className={cn("ml-auto rounded-full bg-[#c9a45c]/15 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#d9b66b]",collapsed&&"lg:hidden")}>AI</span>}</button>)}</div></div>)}
          </nav>
          <div className={cn("m-3 rounded-2xl border border-[#c9a45c]/15 bg-gradient-to-br from-[#c9a45c]/[.09] to-transparent p-3",collapsed&&"lg:hidden")}><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#d7b66e]"/><span className="text-[10px] font-semibold text-white/75">Built for your vision</span></div><p className="mt-2 text-[10px] leading-relaxed text-white/35">Design, manage and publish your artist world from one place.</p></div>
        </aside>
        {open&&<button aria-label="Close navigation" onClick={()=>setOpen(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden"/>}
        <main className="min-w-0 flex-1 bg-[radial-gradient(ellipse_at_top_right,rgba(201,164,92,.055),transparent_35%)] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
          <div className="mx-auto max-w-[1500px]">
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/[.06] pb-5"><div><p className="text-[9px] font-semibold uppercase tracking-[.28em] text-[#c9a45c]/70">CM Studio / {current?.label??"Workspace"}</p><h1 className="display mt-1 text-2xl tracking-wide text-white sm:text-3xl">{current?.label??"Workspace"}</h1></div><div className="hidden items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-[9px] uppercase tracking-widest text-white/35 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> Private admin</div></div>
            {panels[tab]}
          </div>
        </main>
      </div>
    </div>
  );
}
