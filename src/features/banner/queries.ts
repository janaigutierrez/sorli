import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export type SiteBanner = Tables<"site_banner">;

export async function getBanner(): Promise<SiteBanner | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("site_banner").select("*").eq("id", 1).maybeSingle();
  return data;
}
