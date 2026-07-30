import { createFileRoute } from "@tanstack/react-router";
import { SiteShell, PageHeader, useSiteSettings } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage } from "@/components/site/media-image";

const TITLE = "About — Chiz Montana";
const DESC = "The story of Chiz Montana: the journey, the sound, and a catalogue spanning Amapiano, Hip-Hop and Drill.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { data: settings } = useSiteSettings();
  const genres = settings?.genres?.length ? settings.genres : ["Amapiano", "Hip-Hop", "Drill"];

  return (
    <SiteShell>
      <PageHeader eyebrow="The Artist" title="About" description={DESC} />
      <Section>
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-12">
            <Reveal>
              <SectionHeading eyebrow="Biography" title="Who is Chiz Montana" />
              {settings?.biography ? (
                <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {settings.biography.split("\n").filter(Boolean).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              ) : (
                <EmptyState title="Biography coming soon" hint="The artist biography will be published here." />
              )}
            </Reveal>

            <Reveal>
              <SectionHeading eyebrow="Journey" title="The music journey" />
              {settings?.journey ? (
                <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {settings.journey.split("\n").filter(Boolean).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              ) : (
                <EmptyState title="Journey coming soon" hint="Milestones and the road so far will appear here." />
              )}
            </Reveal>
          </div>

          <aside className="space-y-6">
            {settings?.hero_image_url && (
              <MediaImage path={settings.hero_image_url} alt="Chiz Montana" className="aspect-[3/4] w-full rounded-2xl" />
            )}
            <div className="surface rounded-2xl p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">Genres</p>
              <ul className="mt-4 space-y-2">
                {genres.map((g) => (
                  <li key={g} className="display text-2xl">{g}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Section>
    </SiteShell>
  );
}