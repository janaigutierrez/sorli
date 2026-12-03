import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { SiteBanner } from "@/features/banner/components/site-banner";
import { getBanner } from "@/features/banner/queries";
import { getUnreadCount } from "@/features/notifications/queries";
import { requireMember } from "@/lib/auth";

/** Zona de membres: tota pàgina aquí dins requereix un membre actiu. */
export default async function MembersLayout({ children }: { children: ReactNode }) {
  const profile = await requireMember();
  const [unreadCount, banner] = await Promise.all([getUnreadCount(), getBanner()]);

  return (
    <>
      <Header profileHref={`/perfil/${profile.username}`} unreadCount={unreadCount} />
      {children}
      {banner?.active && banner.image_path ? (
        <SiteBanner
          imagePath={banner.image_path}
          linkUrl={banner.link_url}
          altText={banner.alt_text}
          intervalSeconds={banner.interval_seconds}
          version={banner.updated_at}
        />
      ) : null}
    </>
  );
}
