"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { formatPostDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { getNotifications, type NotificationView } from "./queries";

/** Marca com a llegides totes les notificacions de l'usuari (la RLS limita a les seves). */
export async function markAllNotificationsRead() {
  await requireMember();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  revalidatePath("/", "layout");
}

/** Marca UNA notificació com a llegida (en clicar-la). */
export async function markNotificationRead(id: string) {
  await requireMember();
  if (!z.uuid().safeParse(id).success) return;
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  revalidatePath("/", "layout");
}

export type NotificationItem = NotificationView & { dateLabel: string };

/** Les últimes notificacions per al desplegable de la capçalera. */
export async function latestNotifications(): Promise<NotificationItem[]> {
  await requireMember();
  const list = await getNotifications(8);
  return list.map((n) => ({ ...n, dateLabel: formatPostDate(n.created_at) }));
}
