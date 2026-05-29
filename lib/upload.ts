import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 6 * 1024 * 1024; // 6 MB
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function uploadImage(file: File): Promise<string> {
  if (!OK_TYPES.includes(file.type)) {
    throw new Error("Use a JPEG, PNG, WebP, GIF or AVIF image.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Image too large (max 6 MB).");
  }

  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from("photos").upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from("photos").getPublicUrl(path);
  return data.publicUrl;
}
