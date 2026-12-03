import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { SongCover } from "@/features/personal/components/colla-music-box";
import { getRecentPlaylists, getRecentSongs } from "@/features/personal/queries";
import { MemberAvatar } from "@/features/profiles/components/member-link";
import { requireMember } from "@/lib/auth";
import { formatPostDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Música de la colla" };

/** Totes les cançons i playlists que ha compartit la colla, les més noves primer. */
export default async function CollaMusicPage() {
  const me = await requireMember();
  const [songs, playlists] = await Promise.all([getRecentSongs(100), getRecentPlaylists(30)]);

  return (
    <PageShell>
      <div className="grid gap-3 lg:grid-cols-[1fr_300px] lg:items-start">
        <Card>
          <CardHeader
            title={`🎧 Cançons compartides (${songs.length})`}
            action={<Link href={`/perfil/${me.username}/musica`}>Afegeix-ne una</Link>}
          />
          {songs.length === 0 ? (
            <p className="p-6 text-center text-tinta-suau">Encara no hi ha cap cançó.</p>
          ) : (
            <ul className="divide-y divide-linia-suau">
              {songs.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-3 py-2">
                  <SongCover song={s} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{s.title}</p>
                    <p className="truncate text-sm text-tinta-suau">{s.artist}</p>
                  </div>
                  {s.owner ? (
                    <div className="hidden items-center gap-1.5 text-xs text-tinta-suau sm:flex">
                      <MemberAvatar member={s.owner} size="xs" />
                      <span>
                        {s.owner.display_name.split(" ")[0]}
                        <br />
                        {formatPostDate(s.created_at)}
                      </span>
                    </div>
                  ) : null}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs">
                    Escolta ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="🎶 Playlists" />
          {playlists.length === 0 ? (
            <p className="p-4 text-center text-sm text-tinta-suau">Encara no hi ha cap playlist.</p>
          ) : (
            <ul className="divide-y divide-linia-suau">
              {playlists.map((p) => (
                <li key={p.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden border border-linia bg-sorli-50">
                    {p.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- portada de Spotify
                      <img src={p.cover_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
                    ) : (
                      "🎶"
                    )}
                  </span>
                  <div className="min-w-0">
                    <a href={p.spotify_url} target="_blank" rel="noopener noreferrer" className="block truncate font-bold">
                      {p.title}
                    </a>
                    {p.owner ? (
                      <Link href={`/perfil/${p.owner.username}/musica`} className="text-xs">
                        de {p.owner.display_name.split(" ")[0]}
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
