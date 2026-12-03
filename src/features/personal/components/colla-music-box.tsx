import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { MusicIcon } from "@/components/ui/icons";
import { formatPostDate } from "@/lib/dates";
import { mediaUrl } from "@/lib/media";
import type { SongWithOwner } from "../queries";

/** Portada d'una cançó: pujada (privada) o externa (Spotify/YouTube). */
export function SongCover({ song, className }: { song: SongWithOwner; className: string }) {
  const src = mediaUrl("photos", song.cover_path) ?? song.cover_url;
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden border border-linia bg-sorli-50 ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- portada externa o privada
        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        <span>🎵</span>
      )}
    </span>
  );
}

/** Bloc lateral "Què escolta la colla": últimes cançons compartides per tothom. */
export function CollaMusicBox({ songs }: { songs: SongWithOwner[] }) {
  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-1">
            <MusicIcon className="size-[14px]" /> Què escolta la colla
          </span>
        }
        action={<Link href="/musica">Veure-ho tot</Link>}
      />
      {songs.length === 0 ? (
        <CardBody className="text-center text-xs text-tinta-suau">
          Ningú ha compartit cap cançó encara. Afegeix-ne des de la pestanya Música del teu perfil.
        </CardBody>
      ) : (
        <ul className="divide-y divide-linia-suau">
          {songs.map((s) => (
            <li key={s.id} className="flex items-center gap-2 px-2.5 py-1.5">
              <a href={s.url} target="_blank" rel="noopener noreferrer" title="Escolta-la">
                <SongCover song={s} className="size-10" />
              </a>
              <div className="min-w-0 flex-1 text-xs">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="block truncate font-bold text-tinta">
                  {s.title}
                </a>
                <p className="truncate text-tinta-suau">{s.artist}</p>
                {s.owner ? (
                  <p className="truncate text-tinta-suau">
                    <Link href={`/perfil/${s.owner.username}/musica`}>{s.owner.display_name.split(" ")[0]}</Link>
                    {" · "}
                    {formatPostDate(s.created_at)}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
