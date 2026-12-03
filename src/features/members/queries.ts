import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Publicacions noves de cada membre des de la teva última visita: autor → nombre. */
export async function getNewPostsByMember(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("new_posts_by_member");
  return Object.fromEntries((data ?? []).map((r) => [r.author_id, Number(r.new_count)]));
}
