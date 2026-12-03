"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "@/components/ui/icons";
import { latestNotifications, markAllNotificationsRead, type NotificationItem } from "../actions";
import { NotificationRow } from "./notification-row";

/** 🔔 de la capçalera amb desplegable de les últimes notificacions (clàssic). */
export function NotificationBell({ unreadCount }: { unreadCount: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [pending, startTransition] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  // Tanca en clicar fora o amb Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) startTransition(async () => setItems(await latestNotifications()));
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unreadCount > 0 ? `Notificacions: ${unreadCount} sense llegir` : "Notificacions"}
        className={`relative flex size-[30px] items-center justify-center text-white hover:bg-sorli-700 ${open ? "bg-sorli-700" : ""}`}
      >
        <BellIcon />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-4 border border-[#8f2c2c] bg-perill px-0.5 text-center text-[10px] leading-[14px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute top-[34px] left-0 z-40 w-[min(340px,calc(100vw-24px))] border border-linia bg-paper text-tinta shadow-[0_3px_8px_rgba(0,0,0,.25)] sm:left-auto sm:-right-24">
          <div className="flex items-center justify-between border-b border-linia-suau bg-[#f2f5f5] px-3 py-1.5">
            <b className="text-sm">Notificacions</b>
            {unreadCount > 0 ? (
              <button
                type="button"
                className="text-xs text-sorli-700 hover:underline"
                onClick={() =>
                  startTransition(async () => {
                    await markAllNotificationsRead();
                    setItems(await latestNotifications());
                    router.refresh();
                  })
                }
              >
                Marca-les totes com a llegides
              </button>
            ) : null}
          </div>
          {items === null || (pending && items.length === 0) ? (
            <p className="px-3 py-4 text-center text-sm text-tinta-suau">Carregant…</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-tinta-suau">No tens cap notificació.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-linia-suau overflow-y-auto">
              {items.map((n) => (
                <NotificationRow key={n.id} n={n} dateLabel={n.dateLabel} compact onNavigate={() => setOpen(false)} />
              ))}
            </ul>
          )}
          <Link
            href="/notificacions"
            onClick={() => setOpen(false)}
            className="block border-t border-linia-suau bg-[#f2f5f5] py-1.5 text-center text-xs font-bold"
          >
            Veure-les totes
          </Link>
        </div>
      ) : null}
    </div>
  );
}
