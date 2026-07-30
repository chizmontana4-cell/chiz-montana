import { supabase } from "@/integrations/supabase/client";

const BUCKET = "media";

export async function uploadMedia(file: File, folder: string) {
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function signedUrl(path: string | null | undefined, ttl = 3600) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, ttl);
  if (error) return null;
  return data.signedUrl;
}

export async function removeMedia(path: string | null | undefined) {
  if (!path) return;
  if (/^https?:\/\//i.test(path)) return;
  await supabase.storage.from(BUCKET).remove([path]);
}