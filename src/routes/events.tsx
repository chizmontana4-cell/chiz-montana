import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Ticket } from "lucide-react";
import { SiteShell, PageHeader } from "@/components/site/site-shell";
import { Section, SectionHeading, EmptyState } from "@/components/site/section";
import { Reveal } from "@/components/site/reveal";
import { MediaImage } from "@/components/site/media-image";
import { Countdown } from "@/components/site/countdown";
import { fetchEvents, type EventRow } from "@/lib/content";

const TITLE = "Events — Chiz Montana";
const DESC = "Upcoming Chiz Montana performances, festival dates and live shows with tickets and countdowns.";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: EventsPage,
});

function EventCard({ event, past }: { event: EventRow; past?: boolean }) {
  const date = new Date(event.starts_at);
  return (
    <div className={past ? "surface rounded-2xl p-5 opacity-60" : "surface rounded-2xl p-5"}>
      <div className="grid gap-5 sm:grid-cols-[140px_minmax(0,1fr)]">
        {event.poster_url ? (
          <MediaImage path={event.poster_url} alt={event.title} className="aspect-[3/4] w-full rounded-xl" />
        ) : (
          <div className="grid aspect-[3/4] w-full place-items-center rounded-xl border border-border">
            <div className="text-center">
              <p className="display text-4xl text-gold">{date.getDate()}</p>
              <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                {date.toLocaleString(undefined, { month: "short" })} {date.getFullYear()}
              </p>
            </div>
          </div>
        )}
        <div className="min-w-0">
          <h3 className="display text-2xl">{event.title}</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{[event.venue, event.city, event.country].filter(Boolean).join(", ") || "Venue TBA"}</span>
          </p>
          <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
            {date.toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}
          </p>
          {event.description && <p className="mt-3 text-sm text-muted-foreground">{event.description}</p>}
          {!past && (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Countdown date={event.starts_at} />
              {event.ticket_url && (
                <a
                  href={event.ticket_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground"
                >
                  <Ticket className="h-3.5 w-3.5" /> Tickets
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EventsPage() {
  const { data: events = [] } = useQuery({ queryKey: ["events"], queryFn: fetchEvents });
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() >= now);
  const past = events.filter((e) => new Date(e.starts_at).getTime() < now).reverse();

  return (
    <SiteShell>
      <PageHeader eyebrow="Live" title="Events" description={DESC} />
      <Section>
        <SectionHeading eyebrow="Upcoming" title="Next performances" />
        {upcoming.length === 0 ? (
          <EmptyState title="No shows announced yet" hint="Announced dates will appear here with a live countdown." />
        ) : (
          <div className="space-y-5">
            {upcoming.map((e, i) => (
              <Reveal key={e.id} delay={i * 60}>
                <EventCard event={e} />
              </Reveal>
            ))}
          </div>
        )}

        {past.length > 0 && (
          <div className="mt-16">
            <SectionHeading eyebrow="Archive" title="Past shows" />
            <div className="space-y-5">
              {past.map((e) => (
                <EventCard key={e.id} event={e} past />
              ))}
            </div>
          </div>
        )}
      </Section>
    </SiteShell>
  );
}