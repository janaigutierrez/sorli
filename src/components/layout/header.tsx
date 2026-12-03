import Link from "next/link";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { MemberSearch } from "@/features/profiles/components/member-search";
import { NavLinks } from "./nav-links";

/**
 * Capçalera horitzontal amb degradat turquesa:
 * logo · 🔔 notificacions · cercador amb suggeriments · navegació amb icones.
 */
export function Header({
  profileHref,
  unreadCount = 0,
}: {
  profileHref?: string;
  unreadCount?: number;
}) {
  return (
    <header className="bg-capcalera relative z-30 border-b border-sorli-800 text-white">
      <div className="mx-auto flex h-[42px] max-w-[980px] items-center gap-1.5 px-2 sm:gap-3 sm:px-3">
        <Link
          href="/inici"
          className="mr-1 text-[22px] leading-none font-bold tracking-tight text-white no-underline hover:no-underline"
        >
          sorli
        </Link>
        <NotificationBell unreadCount={unreadCount} />
        <MemberSearch />
        <NavLinks profileHref={profileHref ?? "/perfil"} />
      </div>
    </header>
  );
}
