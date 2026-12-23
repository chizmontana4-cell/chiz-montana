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

// The media bucket is public. Use stable public URLs for site images so
// visitors do not depend on temporary signed URLs or an admin session.
export async function signedUrl(path: string | null | undefined, _ttl = 3600) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl || null;
}

export async function removeMedia(path: string | null | undefined) {
  if (!path) return;
  if (/^https?:\/\//i.test(path)) return;
  await supabase.storage.from(BUCKET).remove([path]);
}
