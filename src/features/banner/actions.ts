"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { isOwnStoragePath } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

const bannerSchema = z.object({
  imagePath: z.string().nullable(),
  linkUrl: z.union([
    z.literal("").transform(() => null),
    z.string().trim().max(2000).pipe(z.url({ protocol: /^https?$/, error: "L'enllaç ha de començar per https://" })),
  ]),
  altText: z.string().trim().max(200).transform((v) => v || null),
  intervalSeconds: z.coerce.number().int().min(5).max(86400),
  active: z.boolean(),
});

/** Desa el banner (només admin; la RLS també ho exigeix). */
export async function saveBanner(input: z.input<typeof bannerSchema>): Promise<ActionResult> {
  const me = await requireAdmin();
  const parsed = bannerSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dades no vàlides.");
  const { imagePath, linkUrl, altText, intervalSeconds, active } = parsed.data;
  if (imagePath && !isOwnStoragePath(imagePath, me.id)) {
    // Si ja era la imatge d'un altre admin, la deixem estar.
    const supabase = await createClient();
    const { data: current } = await supabase.from("site_banner").select("image_path").eq("id", 1).maybeSingle();
    if (current?.image_path !== imagePath) return fail("Imatge no vàlida.");
  }
  if (active && !imagePath) return fail("Per activar el banner cal una imatge.");

  const supabase = await createClient();
  const { data: prev } = await supabase.from("site_banner").select("image_path").eq("id", 1).maybeSingle();
  const { data, error } = await supabase
    .from("site_banner")
    .update({
      image_path: imagePath,
      link_url: linkUrl,
      alt_text: altText,
      interval_seconds: intervalSeconds,
      active,
      updated_by: me.id,
    })
    .eq("id", 1)
    .select("id");
  if (error || !data?.length) return fail("No s'ha pogut desar el banner.");

  if (prev?.image_path && prev.image_path !== imagePath) {
    await supabase.storage.from("photos").remove([prev.image_path]);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
