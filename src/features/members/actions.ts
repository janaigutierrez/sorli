"use server";

import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Has obert l'inici: a partir d'ara, les novetats es compten des d'aquí. */
export async function markFeedSeen() {
  await requireMember();
  const supabase = await createClient();
  await supabase.rpc("mark_feed_seen");
}

/** Has obert el perfil d'un membre: les seves novetats queden vistes. */
export async function markAuthorSeen(authorId: string) {
  await requireMember();
  if (!z.uuid().safeParse(authorId).success) return;
  const supabase = await createClient();
  await supabase.rpc("mark_author_seen", { p_author: authorId });
}
