"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import { markNotificationRead } from "../actions";
import type { NotificationView } from "../queries";
import { NOTIFICATION_TEXT } from "../text";

/**
 * Una notificació. Tot el requadre és clicable: la marca com a llegida
 * i porta a la publicació.
 */
export function NotificationRow({
  n,
  dateLabel,
  compact,
  onNavigate,
}: {
  n: NotificationView;
  dateLabel: string;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (!n.actor) return null;
  const unread = !n.read_at;

  function open() {
    startTransition(async () => {
      if (unread) await markNotificationRead(n.id);
      onNavigate?.();
      if (n.post_id) router.push(`/publicacio/${n.post_id}`);
      else router.refresh();
    });
  }

  return (
    <li>
      <button
        type="button"
        onClick={open}
        disabled={pending}
        className={cn(
          "flex w-full items-center gap-2.5 px-3 text-left hover:bg-sorli-100 disabled:opacity-60",
          compact ? "py-1.5" : "py-2",
          unread && "bg-sorli-50",
        )}
      >
        <Avatar name={n.actor.display_name} src={mediaUrl("avatars", n.actor.avatar_path)} size="xs" />
        <span className="min-w-0 flex-1 text-sm">
          <b className="text-sorli-700">{n.actor.display_name}</b> {NOTIFICATION_TEXT[n.type]}
          <span className="block text-xs text-tinta-suau">
            {dateLabel}
            {unread ? <b className="ml-1.5 text-sorli-700">· nova</b> : null}
          </span>
        </span>
        {unread ? <span className="size-2 shrink-0 rounded-full bg-sorli-500" aria-label="sense llegir" /> : null}
      </button>
    </li>
  );
}
