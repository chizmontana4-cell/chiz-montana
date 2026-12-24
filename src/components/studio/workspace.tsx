import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check, ChevronRight, Eye, Image as ImageIcon,
  LayoutTemplate, Monitor, Palette, RotateCcw, Save, Smartphone, Sparkles,
  WandSparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchSettings, fetchAllTracks, fetchAllVideos, fetchPhotos } from "@/lib/content";
import { MediaImage } from "@/components/site/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Design = {
  accent: string;
  surface: string;
  heroHeight: number;
  heroAlign: "left" | "center";
  heroOverlay: number;
  headingScale: number;
  sectionSpacing: number;
  cardRadius: number;
  smokeOpacity: number;
  smokeBlur: number;
};
const DEFAULTS: Design = {
  accent: "#d4af62", surface: "#090909", heroHeight: 92, heroAlign: "left",
  heroOverlay: 68, headingScale: 100, sectionSpacing: 88, cardRadius: 18,
  smokeOpacity: 0.72, smokeBlur: 42,
};
const TEMPLATES: { id: string; name: string; description: string; design: Design; tag: string }[] = [
  { id: "signature", name: "Gold Signature", description: "Cinematic black, warm gold and spacious artist storytelling.", tag: "Recommended", design: { ...DEFAULTS } },
  { id: "midnight", name: "Midnight Minimal", description: "Quiet luxury, softer contrast and a clean editorial rhythm.", tag: "Minimal", design: { ...DEFAULTS, accent: "#c8c8c8", surface: "#111318", heroHeight: 82, heroOverlay: 82, sectionSpacing: 104, cardRadius: 12 } },
  { id: "stage", name: "After Dark", description: "A bold live-show atmosphere with electric amber highlights.", tag: "Bold", design: { ...DEFAULTS, accent: "#f0a33a", surface: "#100b08", heroHeight: 100, heroOverlay: 58, headingScale: 112, sectionSpacing: 72, cardRadius: 24 } },
  { id: "studio", name: "Studio Editorial", description: "A warmer, gallery-led layout for music, visuals and stories.", tag: "Editorial", design: { ...DEFAULTS, accent: "#b89a70", surface: "#171411", heroHeight: 76, heroAlign: "center", heroOverlay: 72, headingScale: 94, sectionSpacing: 112, cardRadius: 8 } },
  { id: "neon", name: "Neon Pulse", description: "High-energy nightlife styling with vivid colour and sharper contrast.", tag: "Energetic", design: { ...DEFAULTS, accent: "#b5ff4a", surface: "#080d12", heroHeight: 104, heroOverlay: 54, headingScale: 118, sectionSpacing: 68, cardRadius: 22 } },
  { id: "canvas", name: "Clean Canvas", description: "A spacious, calm layout that lets photography and releases lead.", tag: "Clean", design: { ...DEFAULTS, accent: "#e7e1d4", surface: "#171717", heroHeight: 88, heroOverlay: 76, headingScale: 96, sectionSpacing: 124, cardRadius: 4 } },
  { id: "royal", name: "Royal Noir", description: "Deep charcoal, bronze highlights and a refined premium mood.", tag: "Premium", design: { ...DEFAULTS, accent: "#bd8b52", surface: "#100d0b", heroHeight: 96, heroOverlay: 70, headingScale: 108, sectionSpacing: 92, cardRadius: 14 } },
];

function useSiteData() {
  const settings = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const tracks = useQuery({ queryKey: ["all-tracks"], queryFn: fetchAllTracks });
  const videos = useQuery({ queryKey: ["all-videos"], queryFn: fetchAllVideos });
  const photos = useQuery({ queryKey: ["photos"], queryFn: fetchPhotos });
  return { settings, tracks, videos, photos };
}

export function StudioDesignerPanel() {
  const { settings } = useSiteData();
  const qc = useQueryClient();
  const [design, setDesign] = useState<Design>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [activeTemplate, setActiveTemplate] = useState("signature");
  const [previewSection, setPreviewSection] = useState<"hero" | "music" | "gallery">("hero");
  useEffect(() => {
    const saved = (settings.data?.socials as any)?.studio_design;
    try {
      const draft = localStorage.getItem("cm-studio-design-draft");
      if (draft) { setDesign({ ...DEFAULTS, ...JSON.parse(draft) }); return; }
    } catch { /* ignore an invalid local draft */ }
    if (saved) setDesign({ ...DEFAULTS, ...saved });
  }, [settings.data?.id, settings.data?.socials]);
  const dirty = useMemo(() => JSON.stringify(design) !== JSON.stringify({ ...DEFAULTS, ...((settings.data?.socials as any)?.studio_design ?? {}) }), [design, settings.data?.socials]);
  function change<K extends keyof Design>(key: K, value: Design[K]) { setDesign((current) => ({ ...current, [key]: value })); }
  async function publish() {
    if (!settings.data?.id) return toast.error("Website settings are not available.");
    setSaving(true);
    try {
      const socials = { ...(settings.data.socials ?? {}), studio_design: design, visual_effects: { smokeOpacity: design.smokeOpacity, smokeBlur: design.smokeBlur } } as any;
      const { error } = await supabase.from("site_settings").update({ socials } as never).eq("id", settings.data.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      localStorage.removeItem("cm-studio-design-draft");
      toast.success("Your approved visual design has been published.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not publish design."); }
    finally { setSaving(false); }
  }
  function reset() { setDesign(DEFAULTS); setActiveTemplate("signature"); }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[.28em] text-primary">Creative workspace</p><h2 className="display mt-2 text-3xl sm:text-4xl">Website Designer</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Shape your artist website visually. Adjust the design, inspect a live preview, then publish when you're happy.</p></div>
        <div className="flex gap-2"><Button variant="outline" onClick={reset}><RotateCcw className="mr-2 h-4 w-4"/>Reset</Button><Button onClick={publish} disabled={saving || !dirty}><Save className="mr-2 h-4 w-4"/>{saving ? "Publishing…" : "Publish design"}</Button></div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,.8fr)]">
        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card/70">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2"><Eye className="h-4 w-4 text-primary"/><span className="text-sm font-semibold">Live design preview</span><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-500">Draft</span></div>
            <div className="flex gap-1 rounded-xl border border-border/70 p-1"><button onClick={()=>setDevice("desktop")} className={cn("rounded-lg p-2",device==="desktop"?"bg-primary/15 text-primary":"text-muted-foreground")} aria-label="Desktop preview"><Monitor className="h-4 w-4"/></button><button onClick={()=>setDevice("mobile")} className={cn("rounded-lg p-2",device==="mobile"?"bg-primary/15 text-primary":"text-muted-foreground")} aria-label="Mobile preview"><Smartphone className="h-4 w-4"/></button></div>
          </div>
          <div className="bg-[#050505] p-3 sm:p-5">
            {previewSection === "hero" ? (<div className={cn("mx-auto overflow-hidden border border-white/10 bg-[#090909] shadow-2xl transition-all",device==="mobile"?"max-w-[330px] rounded-[28px]":"w-full rounded-2xl")}>
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><span className="text-[10px] font-black tracking-[.22em]" style={{color:design.accent}}>CM&nbsp; CHIZ MONTANA</span><div className="flex gap-3 text-[8px] uppercase tracking-widest text-white/55"><span>Music</span><span>Videos</span><span>About</span></div></div>
              <div className="relative flex flex-col justify-center overflow-hidden px-5" style={{minHeight:device==="mobile"?Math.min(540,design.heroHeight*4.5):Math.min(560,design.heroHeight*5.5),background: "radial-gradient(ellipse at 78% 28%, "+design.accent+"44, transparent 40%), linear-gradient(120deg, "+design.surface+", #17130d 75%, #050505)",textAlign:design.heroAlign==="center"?"center":"left",alignItems:design.heroAlign==="center"?"center":"flex-start"}}>
                <div className="absolute inset-0" style={{background:"rgba(0,0,0,"+(design.heroOverlay/100)+")"}}/>
                <div className="relative z-10 max-w-full"><div className="mb-5 h-16 w-16 rounded-full border-2 p-1" style={{borderColor:design.accent}}><div className="h-full w-full rounded-full bg-gradient-to-br from-stone-500 to-stone-900"/></div><p className="text-[8px] uppercase tracking-[.35em]" style={{color:design.accent}}>Amapiano · Hip-Hop · Drill</p><h3 className="display mt-3 leading-[.88] text-white" style={{fontSize:(device==="mobile"?46:68)*design.headingScale/100}}>CHIZ<br/><span style={{color:design.accent}}>MONTANA</span></h3><p className="mt-4 max-w-xs text-[10px] leading-relaxed text-white/65">The official home of Chiz Montana. Music, stories and new releases.</p><div className="mt-5 inline-flex rounded-full px-5 py-2 text-[8px] font-bold uppercase tracking-widest text-black" style={{background:design.accent}}>Listen now&nbsp; ↗</div></div>
              </div>
              <div className="space-y-3 p-4"><p className="text-[8px] uppercase tracking-[.3em]" style={{color:design.accent}}>Explore the world</p><div className="grid grid-cols-2 gap-3"><div className="aspect-square bg-gradient-to-br from-stone-700 to-stone-950" style={{borderRadius:design.cardRadius}}/><div className="aspect-square bg-gradient-to-br from-amber-900/60 to-stone-950" style={{borderRadius:design.cardRadius}}/></div><p className="text-center text-[8px] text-white/35">Preview artwork · actual website content remains unchanged</p></div>
            </div>) : previewSection === "music" ? (
              <div className={cn("mx-auto min-h-[420px] border border-white/10 p-5 sm:p-7",device==="mobile"?"max-w-[330px] rounded-[28px]":"w-full rounded-2xl")} style={{background:design.surface}}>
                <div className="mb-8 flex items-center justify-between"><span className="text-[10px] font-black tracking-[.22em]" style={{color:design.accent}}>CM · MUSIC</span><span className="text-[8px] uppercase tracking-widest text-white/45">All releases</span></div>
                <p className="text-[8px] uppercase tracking-[.3em]" style={{color:design.accent}}>Discography</p><h3 className="display mt-2 text-4xl text-white">THE MUSIC</h3>
                <div className="mt-6 grid grid-cols-2 gap-3">{[1,2].map((n)=><div key={n} className="overflow-hidden" style={{borderRadius:design.cardRadius}}><div className="aspect-square bg-gradient-to-br from-stone-600 via-stone-900 to-black"/><p className="mt-2 text-[10px] font-semibold text-white">Latest release {n}</p><p className="mt-1 text-[8px] text-white/40">CHIZ MONTANA</p></div>)}</div>
              </div>
            ) : (
              <div className={cn("mx-auto min-h-[420px] border border-white/10 p-5 sm:p-7",device==="mobile"?"max-w-[330px] rounded-[28px]":"w-full rounded-2xl")} style={{background:design.surface}}>
                <div className="mb-8 flex items-center justify-between"><span className="text-[10px] font-black tracking-[.22em]" style={{color:design.accent}}>CM · GALLERY</span><span className="text-[8px] uppercase tracking-widest text-white/45">Visual archive</span></div>
                <p className="text-[8px] uppercase tracking-[.3em]" style={{color:design.accent}}>Behind the music</p><h3 className="display mt-2 text-4xl text-white">THE GALLERY</h3>
                <div className="mt-6 grid grid-cols-2 gap-3">{[1,2,3,4].map((n)=><div key={n} className="aspect-square bg-gradient-to-br from-stone-600 via-stone-900 to-black" style={{borderRadius:design.cardRadius}}/>)}</div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border/60 p-4">{(["hero","music","gallery"] as const).map((s)=><button key={s} onClick={()=>setPreviewSection(s)} className={cn("rounded-full px-3 py-1.5 text-xs capitalize",previewSection===s?"bg-primary/15 text-primary":"text-muted-foreground hover:bg-muted")}>{s} preview</button>)}<span className="ml-auto self-center text-[10px] text-muted-foreground">Illustrative preview · real content preserved</span></div>
        </section>
        <section className="space-y-4">
          <div className="rounded-3xl border border-border/70 bg-card/70 p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Palette className="h-4 w-4 text-primary"/><h3 className="font-semibold">Design controls</h3></div>
            <div className="space-y-5">
              <div><Label>Accent colour</Label><div className="mt-2 flex items-center gap-3"><input aria-label="Accent colour" type="color" value={design.accent} onChange={e=>change("accent",e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"/><Input value={design.accent} onChange={e=>change("accent",e.target.value)} className="font-mono uppercase"/></div></div>
              <div><Label>Background colour</Label><div className="mt-2 flex items-center gap-3"><input aria-label="Background colour" type="color" value={design.surface} onChange={e=>change("surface",e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"/><Input value={design.surface} onChange={e=>change("surface",e.target.value)} className="font-mono uppercase"/></div></div>
              <RangeControl label="Banner height" value={design.heroHeight} min={60} max={120} suffix="vh" onChange={v=>change("heroHeight",v)}/>
              <RangeControl label="Banner overlay" value={design.heroOverlay} min={0} max={95} suffix="%" onChange={v=>change("heroOverlay",v)}/>
              <RangeControl label="Heading size" value={design.headingScale} min={75} max={130} suffix="%" onChange={v=>change("headingScale",v)}/>
              <RangeControl label="Section spacing" value={design.sectionSpacing} min={48} max={140} suffix="px" onChange={v=>change("sectionSpacing",v)}/>
              <RangeControl label="Card corners" value={design.cardRadius} min={0} max={36} suffix="px" onChange={v=>change("cardRadius",v)}/>
              <div><Label>Banner content alignment</Label><div className="mt-2 grid grid-cols-2 gap-2"><Button variant={design.heroAlign==="left"?"default":"outline"} onClick={()=>change("heroAlign","left")}>Left aligned</Button><Button variant={design.heroAlign==="center"?"default":"outline"} onClick={()=>change("heroAlign","center")}>Centered</Button></div></div>
              <RangeControl label="Smoke strength" value={Math.round(design.smokeOpacity*100)} min={0} max={100} suffix="%" onChange={v=>change("smokeOpacity",v/100)}/>
              <RangeControl label="Smoke softness" value={design.smokeBlur} min={8} max={80} suffix="px" onChange={v=>change("smokeBlur",v)}/>
            </div>
          </div>
          <div className="rounded-3xl border border-primary/20 bg-primary/5 p-4"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary"/><p className="text-sm font-semibold">Design with CHIZ AI</p></div><p className="mt-1 text-xs text-muted-foreground">Ask CHIZ AI to suggest colours, spacing and banner settings. Apply its recommendations here, preview them, then publish.</p><Button variant="outline" className="mt-3 w-full" onClick={()=>toast("Open CHIZ AI from the sidebar to discuss a design. Changes stay in draft until you publish.")}><WandSparkles className="mr-2 h-4 w-4"/>Open AI design assistant</Button></div>
        </section>
      </div>
    </div>
  );
}

function RangeControl({label,value,min,max,suffix,onChange}:{label:string;value:number;min:number;max:number;suffix:string;onChange:(value:number)=>void}) {
  return <div><div className="mb-2 flex items-center justify-between gap-3"><Label>{label}</Label><span className="text-xs font-semibold tabular-nums text-primary">{value}{suffix}</span></div><input aria-label={label} type="range" min={min} max={max} value={value} onChange={e=>onChange(Number(e.target.value))} className="w-full accent-[#c9a45c]"/></div>;
}

export function StudioTemplatesPanel({ onOpenDesigner }: { onOpenDesigner: () => void }) {
  const [selected,setSelected] = useState("signature");
  function applyTemplate() {
    const template=TEMPLATES.find(t=>t.id===selected);
    if(!template) return;
    localStorage.setItem("cm-studio-builder-draft", JSON.stringify(template.design));
    toast.success("Template loaded into your design draft. Review it before publishing.");
    onOpenDesigner();
  }
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[.28em] text-primary">Design library</p><h2 className="display mt-2 text-3xl sm:text-4xl">Templates</h2><p className="mt-2 text-sm text-muted-foreground">Choose a visual direction for your artist website. Each template uses your saved website settings and can be customised afterwards.</p></div><div className="grid gap-4 sm:grid-cols-2">{TEMPLATES.map(t=><button key={t.id} onClick={()=>setSelected(t.id)} className={cn("overflow-hidden rounded-3xl border text-left transition",selected===t.id?"border-primary ring-2 ring-primary/20":"border-border/70 hover:border-primary/50")}><div className="relative flex h-48 flex-col justify-center overflow-hidden p-6" style={{background:"radial-gradient(circle at 80% 25%, "+t.design.accent+"66, transparent 42%), "+t.design.surface}}><span className="text-[9px] font-bold uppercase tracking-[.28em]" style={{color:t.design.accent}}>CHIZ MONTANA</span><span className="display mt-3 text-4xl leading-none text-white">CHIZ<br/><span style={{color:t.design.accent}}>MONTANA</span></span><div className="mt-4 h-1 w-16 rounded-full" style={{background:t.design.accent}}/><span className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/30 px-2 py-1 text-[9px] uppercase tracking-widest text-white/80">{t.tag}</span></div><div className="p-4"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{t.name}</p>{selected===t.id?<Check className="h-4 w-4 text-primary"/>:<ChevronRight className="h-4 w-4 text-muted-foreground"/>}</div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.description}</p></div></button>)}</div><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/60 p-4"><div><p className="text-sm font-semibold">Selected: {TEMPLATES.find(t=>t.id===selected)?.name}</p><p className="mt-1 text-xs text-muted-foreground">Loads as a draft in Website Designer. Nothing changes publicly until you publish.</p></div><Button onClick={applyTemplate}><LayoutTemplate className="mr-2 h-4 w-4"/>Apply template</Button></div></div>;
}

export function StudioMediaPanel() {
  const {tracks,videos,photos}=useSiteData();
  const items=useMemo(()=>[
    ...(tracks.data??[]).map((x:any)=>({id:"track-"+x.id,title:x.title,kind:"Music artwork",image:x.cover_url})),
    ...(videos.data??[]).map((x:any)=>({id:"video-"+x.id,title:x.title,kind:"Video thumbnail",image:x.thumbnail_url})),
    ...(photos.data??[]).map((x:any)=>({id:"photo-"+x.id,title:x.caption||"Gallery image",kind:"Gallery",image:x.image_url})),
  ],[tracks.data,videos.data,photos.data]);
  const [filter,setFilter]=useState("All");
  const shown=items.filter(x=>filter==="All"||x.kind===filter);
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[.28em] text-primary">Asset library</p><h2 className="display mt-2 text-3xl sm:text-4xl">Media Library</h2><p className="mt-2 text-sm text-muted-foreground">Browse the artwork, video thumbnails and gallery images already stored on your website.</p></div><div className="flex flex-wrap gap-2">{["All","Music artwork","Video thumbnail","Gallery"].map(f=><button key={f} onClick={()=>setFilter(f)} className={cn("rounded-full px-4 py-2 text-xs",filter===f?"bg-primary text-primary-foreground":"border border-border text-muted-foreground hover:text-foreground")}>{f}</button>)}</div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{shown.map(item=><article key={item.id} className="overflow-hidden rounded-2xl border border-border/70 bg-card/60"><div className="aspect-square bg-muted">{item.image?<MediaImage path={item.image} alt={item.title} className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8"/></div>}</div><div className="p-3"><p className="truncate text-sm font-semibold">{item.title}</p><p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{item.kind}</p></div></article>)}</div>{shown.length===0&&<div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No media found in this category yet.</div>}</div>;
}
