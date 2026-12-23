import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://chiz-montana.chiz-montana.workers.dev";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const pages = [
          { path: "/", priority: "1.0" },
          { path: "/music", priority: "0.9" },
          { path: "/videos", priority: "0.8" },
          { path: "/about", priority: "0.7" },
          { path: "/events", priority: "0.6" },
          { path: "/gallery", priority: "0.6" },
          { path: "/contact", priority: "0.6" },
        ];
        const urls = pages
          .map(
            ({ path, priority }) =>
              `  <url><loc>${BASE_URL}${path}</loc><changefreq>weekly</changefreq><priority>${priority}</priority></url>`,
          )
          .join("\n");
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
