import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMusic from "./tools/list-music";
import listVideos from "./tools/list-videos";
import listEvents from "./tools/list-events";
import createEvent from "./tools/create-event";
import listNews from "./tools/list-news";
import createNews from "./tools/create-news";
import listFanMessages from "./tools/list-fan-messages";

const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "chiz-montana-hub",
  title: "Chiz Montana Hub",
  version: "0.1.0",
  instructions:
    "Tools for the Chiz Montana artist platform. Read music releases, videos, events, news and fan/booking messages, and create new events or news posts. All calls act as the signed-in Chiz Montana account.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listMusic, listVideos, listEvents, createEvent, listNews, createNews, listFanMessages],
});