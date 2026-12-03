import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";
import type { ProfileSummary } from "@/features/profiles/queries";

export type NotificationView = {
  id: string;
  type: Enums<"notification_type">;
  post_id: string | null;
  read_at: string | null;
  created_at: string;
  actor: ProfileSummary | null;
};

/** Nombre de notificacions sense llegir (per a la capçalera). */
export const getUnreadCount = cache(async () => {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return count ?? 0;
});

export const NOTIFICATIONS_PAGE = 20;

export async function getNotifications(limit = NOTIFICATIONS_PAGE) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select(
      "id, type, post_id, read_at, created_at, actor:profiles!notifications_actor_id_fkey(id, username, display_name, avatar_path)",
    )
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(1, limit), 300))
    .returns<NotificationView[]>();
  return data ?? [];
}

/** Pàgina de notificacions amb "Carrega'n més" (?mostra=N). */
export async function getNotificationsPage(shown: number) {
  const max = Math.min(Math.max(NOTIFICATIONS_PAGE, Math.floor(shown) || NOTIFICATIONS_PAGE), 300);
  const rows = await getNotifications(max + 1);
  return { notifications: rows.slice(0, max), hasMore: rows.length > max, shown: max };
}
