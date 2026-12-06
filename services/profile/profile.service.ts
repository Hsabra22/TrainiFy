import { supabase, type Db } from "@/lib/supabase/client";
import { check, unwrap } from "@/lib/supabase/helpers";
import { AVATAR_MAX_BYTES, AVATAR_TYPES, type Profile, type ProfileUpdateInput } from "@/types/profile.types";

export async function getMyProfile(userId: string, db: Db = supabase): Promise<Profile> {
  return unwrap(await db.from("profiles").select("*").eq("user_id", userId).single(), "Profile not found.");
}

export async function updateMyProfile(userId: string, input: ProfileUpdateInput, db: Db = supabase): Promise<void> {
  check(
    await db
      .from("profiles")
      .update({ full_name: input.full_name, username: input.username, phone: input.phone || null })
      .eq("user_id", userId),
  );
}

/** Uploads an avatar into the user's own storage folder and stores its path. */
export async function uploadAvatar(userId: string, file: File, db: Db = supabase): Promise<string> {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
  if (file.size > AVATAR_MAX_BYTES) throw new Error("The image must be 5 MB or smaller.");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const upload = await db.storage.from("images").upload(path, file, { contentType: file.type, upsert: false });
  if (upload.error) throw new Error(upload.error.message);
  check(await db.from("profiles").update({ avatar_path: path }).eq("user_id", userId));
  return path;
}

export async function removeAvatar(userId: string, db: Db = supabase): Promise<void> {
  check(await db.from("profiles").update({ avatar_path: null }).eq("user_id", userId));
}
