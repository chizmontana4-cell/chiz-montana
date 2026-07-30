import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteShell, PageHeader, useSiteSettings } from "@/components/site/site-shell";
import { Section } from "@/components/site/section";
import { SocialLinks } from "@/components/site/social-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const TITLE = "Contact & Booking — Chiz Montana";
const DESC = "Book Chiz Montana for shows, features and collaborations, or reach the team directly.";

export const Route = createFileRoute("/contact")({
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
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  subject: z.string().trim().max(150).optional(),
  message: z.string().trim().min(1, "Message is required").max(2000),
});

function ContactPage() {
  const { data: settings } = useSiteSettings();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = schema.safeParse({
      name: fd.get("name"),
      email: fd.get("email"),
      subject: fd.get("subject"),
      message: fd.get("message"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject || null,
      body: parsed.data.message,
    });
    setBusy(false);
    if (error) toast.error("Could not send your message. Please try again.");
    else {
      toast.success("Message sent — the team will be in touch.");
      form.reset();
    }
  }

  return (
    <SiteShell>
      <PageHeader eyebrow="Get in touch" title="Booking & Contact" description={DESC} />
      <Section>
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_300px]">
          <form onSubmit={submit} className="surface min-w-0 space-y-4 rounded-2xl p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required maxLength={100} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required maxLength={255} className="mt-1" />
              </div>
            </div>
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" name="subject" maxLength={150} placeholder="Booking, feature, press…" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" name="message" required maxLength={2000} rows={6} className="mt-1" />
            </div>
            <Button type="submit" disabled={busy} className="w-full sm:w-auto">
              {busy ? "Sending…" : "Send message"}
            </Button>
          </form>

          <aside className="space-y-6">
            {settings?.booking_email && (
              <div className="surface rounded-2xl p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">Booking</p>
                <a
                  href={`mailto:${settings.booking_email}`}
                  className="mt-3 flex items-center gap-2 break-all text-sm text-foreground hover:text-primary"
                >
                  <Mail className="h-4 w-4 shrink-0" /> {settings.booking_email}
                </a>
              </div>
            )}
            <div className="surface rounded-2xl p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">Follow</p>
              <div className="mt-4">
                <SocialLinks socials={settings?.socials} />
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </SiteShell>
  );
}