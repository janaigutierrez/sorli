import type { Metadata } from "next";
import Link from "next/link";
import { MembersBox } from "@/components/layout/members-box";
import { PageShell } from "@/components/layout/page-shell";
import { Card, CardBody } from "@/components/ui/card";
import { MarkFeedSeen } from "@/features/members/components/mark-seen";
import { getNewPostsByMember } from "@/features/members/queries";
import { CollaMusicBox } from "@/features/personal/components/colla-music-box";
import { getRecentSongs } from "@/features/personal/queries";
import { PostComposer } from "@/features/posts/components/post-composer";
import { PostList } from "@/features/posts/components/post-list";
import { getPosts, PAGE_SIZE, parseShown } from "@/features/posts/queries";
import { MemberAvatar } from "@/features/profiles/components/member-link";
import { listMembers } from "@/features/profiles/queries";
import { requireMember } from "@/lib/auth";

export const metadata: Metadata = { title: "Inici" };

export default async function HomePage({ searchParams }: PageProps<"/inici">) {
  const me = await requireMember();
  const { mostra } = await searchParams;

  const [{ posts, hasMore, shown }, members, newCounts, songs] = await Promise.all([
    getPosts({ limit: parseShown(mostra) }),
    listMembers(),
    getNewPostsByMember(),
    getRecentSongs(5),
  ]);

  return (
    <PageShell
      left={
        <nav aria-label="Dreceres" className="space-y-0.5 text-sm">
          <div className="mb-2 flex items-center gap-2 px-1">
            <MemberAvatar member={me} size="xs" />
            <Link href={`/perfil/${me.username}`} className="font-bold">
              {me.display_name}
            </Link>
          </div>
          <SideLink href="/inici" active>Novetats</SideLink>
          <SideLink href={`/perfil/${me.username}`}>El meu mur</SideLink>
          <SideLink href={`/perfil/${me.username}/fotos`}>Fotos</SideLink>
          <SideLink href={`/perfil/${me.username}/wishes`}>Wishes</SideLink>
          <SideLink href="/musica">Música de la colla</SideLink>
          <SideLink href="/notificacions">Notificacions</SideLink>
          {me.role === "admin" ? <SideLink href="/admin">⚙️ Administració</SideLink> : null}
        </nav>
      }
      right={
        <div className="space-y-3">
          <MembersBox members={members} newCounts={newCounts} meId={me.id} />
          <CollaMusicBox songs={songs} />
        </div>
      }
    >
      {/* Després de pintar: les novetats es comptaran a partir d'ara */}
      <MarkFeedSeen />
      <div className="space-y-3">
        <Card>
          <CardBody className="py-2">
            <h1 className="text-xl font-bold text-sorli-800">Benvinguts a Sorli</h1>
          </CardBody>
        </Card>
        <PostComposer viewerId={me.id} wallOwnerId={me.id} />
        <PostList
          posts={posts}
          viewer={{ id: me.id, role: me.role }}
          moreHref={hasMore ? `/inici?mostra=${shown + PAGE_SIZE}` : undefined}
          emptyText="Encara no hi ha res. Sigues el primer a publicar!"
        />
      </div>
    </PageShell>
  );
}

function SideLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block px-2 py-1 font-bold no-underline hover:bg-sorli-50 hover:no-underline ${
        active ? "bg-sorli-100 text-sorli-800" : "text-tinta"
      }`}
    >
      {children}
    </Link>
  );
}
