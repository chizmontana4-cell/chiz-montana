import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Monitor, Smartphone, Save, RotateCcw, Sparkles, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchSettings } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type BuilderDesign = {
  accent: string; surface: string; heroHeight: number; heroAlign: "left" | "center";
  heroOverlay: number; headingScale: number; sectionSpacing: number; cardRadius: number;
  smokeOpacity: number; smokeBlur: number; contentWidth: number; buttonRadius: number;
  fontStyle: "modern" | "editorial" | "classic";
};
const BASE: BuilderDesign = {
  accent: "#d4af62", surface: "#090909", heroHeight: 92, heroAlign: "left",
  heroOverlay: 68, headingScale: 100, sectionSpacing: 88, cardRadius: 18,
  smokeOpacity: .72, smokeBlur: 42, contentWidth: 1152, buttonRadius: 999,
  fontStyle: "modern",
};
const DRAFT_KEY = "cm-studio-builder-draft";

const SECTIONS = [
  { id: "hero", name: "Hero banner", detail: "Artist introduction and main call-to-action" },
  { id: "music", name: "Latest music", detail: "Published releases and streaming links" },
  { id: "video", name: "Featured video", detail: "Your latest visual release" },
  { id: "gallery", name: "Photo gallery", detail: "Published artist photos" },
  { id: "events", name: "Upcoming shows", detail: "Published events and ticket links" },
];

export function StudioBuilderPanel() {
  const { data: settings, isLoading } = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const qc = useQueryClient();
  const [design, setDesign] = useState<BuilderDesign>(BASE);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [saving, setSaving] = useState(false);
  const [sections, setSections] = useState(SECTIONS);
  const [frameReady, setFrameReady] = useState(false);
  const saved = useMemo(() => ({ ...BASE, ...((settings?.socials as any)?.studio_design ?? {}) }), [settings?.socials]);
  const dirty = JSON.stringify(design) !== JSON.stringify(saved);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      setDesign(raw ? { ...BASE, ...JSON.parse(raw) } : saved);
    } catch { setDesign(saved); }
  }, [settings?.id, saved]);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(design));
    const frame = document.getElementById("cm-live-site-preview") as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage({ type: "CM_STUDIO_PREVIEW", design }, window.location.origin);
  }, [design]);

  function update<K extends keyof BuilderDesign>(key: K, value: BuilderDesign[K]) {
    setDesign(current => ({ ...current, [key]: value }));
  }

  async function publish() {
    if (!settings?.id) return toast.error("Website settings are not available yet.");
    setSaving(true);
    try {
      const socials = {
        ...(settings.socials ?? {}),
        studio_design: design,
        visual_effects: { smokeOpacity: design.smokeOpacity, smokeBlur: design.smokeBlur },
      } as any;
      const { error } = await supabase.from("site_settings").update({ socials } as never).eq("id", settings.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      localStorage.removeItem(DRAFT_KEY);
      toast.success("Your website design has been published.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not publish your design.");
    } finally { setSaving(false); }
  }

  function reset() {
    setDesign(saved);
    localStorage.removeItem(DRAFT_KEY);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const next = [...sections];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.28em] text-primary">CM Studio · Creative control</p>
          <h2 className="display mt-2 text-3xl sm:text-4xl">Visual Website Builder</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Edit the design while seeing your real website, with its existing published music, videos and photos, in the preview.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={reset}><RotateCcw className="mr-2 h-4 w-4"/>Discard draft</Button>
          <Button onClick={publish} disabled={saving || !dirty || isLoading}><Save className="mr-2 h-4 w-4"/>{saving ? "Publishing…" : "Publish changes"}</Button>
        </div>
      </div>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.55fr)_minmax(330px,.75fr)]">
        <section className="min-w-0 overflow-hidden rounded-3xl border border-border/70 bg-card/70">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
            <div className="flex items-center gap-2"><Eye className="h-4 w-4 text-primary"/><span className="text-sm font-semibold">Actual website preview</span><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-500">Draft view</span></div>
            <div className="flex gap-1 rounded-xl border border-border/70 p-1">
              <button onClick={()=>setDevice("desktop")} aria-label="Desktop preview" className={cn("rounded-lg p-2",device==="desktop"?"bg-primary/15 text-primary":"text-muted-foreground")}><Monitor className="h-4 w-4"/></button>
              <button onClick={()=>setDevice("mobile")} aria-label="Mobile preview" className={cn("rounded-lg p-2",device==="mobile"?"bg-primary/15 text-primary":"text-muted-foreground")}><Smartphone className="h-4 w-4"/></button>
            </div>
          </div>
          <div className="flex justify-center overflow-auto bg-[#050505] p-3 sm:p-5">
            <div className={cn("overflow-hidden bg-white transition-all duration-300",device==="mobile"?"w-[375px] max-w-full rounded-[28px] border-[5px] border-[#242424]":"w-full rounded-xl")}>
              <iframe id="cm-live-site-preview" title="Live website design preview" src="/?cmStudioPreview=1" onLoad={(event)=>{setFrameReady(true);event.currentTarget.contentWindow?.postMessage({type:"CM_STUDIO_PREVIEW",design},window.location.origin);}} className="h-[720px] w-full border-0" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 text-[11px] text-muted-foreground">
            <span>{frameReady ? "Preview connected to your website" : "Loading your website preview…"}</span>
            <span>Changes stay in draft until you publish</span>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-3xl border border-border/70 bg-card/70 p-4 sm:p-5">
            <div className="mb-5 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary"/><h3 className="font-semibold">Design controls</h3></div>
            <div className="space-y-4">
              <ColorControl label="Accent colour" value={design.accent} onChange={v=>update("accent",v)}/>
              <ColorControl label="Page background" value={design.surface} onChange={v=>update("surface",v)}/>
              <SliderControl label="Hero banner height" value={design.heroHeight} min={55} max={125} suffix="vh" onChange={v=>update("heroHeight",v)}/>
              <SliderControl label="Dark overlay" value={design.heroOverlay} min={0} max={95} suffix="%" onChange={v=>update("heroOverlay",v)}/>
              <SliderControl label="Heading scale" value={design.headingScale} min={75} max={135} suffix="%" onChange={v=>update("headingScale",v)}/>
              <SliderControl label="Section spacing" value={design.sectionSpacing} min={40} max={150} suffix="px" onChange={v=>update("sectionSpacing",v)}/>
              <SliderControl label="Card corner radius" value={design.cardRadius} min={0} max={40} suffix="px" onChange={v=>update("cardRadius",v)}/>
              <SliderControl label="Content width" value={design.contentWidth} min={900} max={1440} suffix="px" onChange={v=>update("contentWidth",v)}/>
              <SliderControl label="Button roundness" value={design.buttonRadius} min={0} max={999} suffix="px" onChange={v=>update("buttonRadius",v)}/>
              <SliderControl label="Smoke opacity" value={Math.round(design.smokeOpacity*100)} min={0} max={100} suffix="%" onChange={v=>update("smokeOpacity",v/100)}/>
              <SliderControl label="Smoke blur" value={design.smokeBlur} min={8} max={80} suffix="px" onChange={v=>update("smokeBlur",v)}/>
              <div><Label>Hero text alignment</Label><div className="mt-2 grid grid-cols-2 gap-2"><Button variant={design.heroAlign==="left"?"default":"outline"} onClick={()=>update("heroAlign","left")}>Left</Button><Button variant={design.heroAlign==="center"?"default":"outline"} onClick={()=>update("heroAlign","center")}>Center</Button></div></div>
              <div><Label>Typography mood</Label><div className="mt-2 grid grid-cols-3 gap-2">{(["modern","editorial","classic"] as const).map(v=><Button key={v} size="sm" variant={design.fontStyle===v?"default":"outline"} onClick={()=>update("fontStyle",v)}>{v}</Button>)}</div></div>
            </div>
          </section>

          <section className="rounded-3xl border border-border/70 bg-card/70 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between"><div><h3 className="font-semibold">Homepage sections</h3><p className="mt-1 text-xs text-muted-foreground">Plan the order of your existing sections.</p></div><Plus className="h-4 w-4 text-primary"/></div>
            <div className="space-y-2">{sections.map((section,index)=><div key={section.id} className="flex items-center gap-2 rounded-xl border border-border/60 p-3"><div className="min-w-0 flex-1"><p className="text-sm font-medium">{section.name}</p><p className="truncate text-[11px] text-muted-foreground">{section.detail}</p></div><button aria-label={"Move "+section.name+" up"} onClick={()=>moveSection(index,-1)} disabled={index===0} className="rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronUp className="h-4 w-4"/></button><button aria-label={"Move "+section.name+" down"} onClick={()=>moveSection(index,1)} disabled={index===sections.length-1} className="rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronDown className="h-4 w-4"/></button></div>)}</div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Section ordering is a design-planning control in this first builder pass. It does not move live sections yet, so your published page structure stays safe.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function ColorControl({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) {
  return <div><Label>{label}</Label><div className="mt-2 flex items-center gap-3"><input aria-label={label} type="color" value={value} onChange={e=>onChange(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"/><Input value={value} onChange={e=>onChange(e.target.value)} className="font-mono uppercase"/></div></div>;
}
function SliderControl({label,value,min,max,suffix,onChange}:{label:string;value:number;min:number;max:number;suffix:string;onChange:(v:number)=>void}) {
  return <div><div className="mb-2 flex items-center justify-between gap-3"><Label>{label}</Label><span className="text-xs font-semibold tabular-nums text-primary">{value}{suffix}</span></div><input aria-label={label} type="range" min={min} max={max} value={value} onChange={e=>onChange(Number(e.target.value))} className="w-full accent-[#c9a45c]"/></div>;
}
