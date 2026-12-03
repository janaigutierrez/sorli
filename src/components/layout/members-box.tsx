import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BellIcon } from "@/components/ui/icons";
import { MemberAvatar } from "@/features/profiles/components/member-link";
import type { ProfileSummary } from "@/features/profiles/queries";

/**
 * Bloc lateral "Membres" amb la graella d'avatars. Si un membre ha publicat
 * alguna cosa des de la teva última visita, porta una 🔔 amb el nombre.
 */
export function MembersBox({
  members,
  newCounts = {},
  meId,
}: {
  members: ProfileSummary[];
  newCounts?: Record<string, number>;
  meId?: string;
}) {
  const others = members.filter((m) => m.id !== meId);
  // Primer els que tenen novetats.
  const sorted = [...others].sort((a, b) => (newCounts[b.id] ?? 0) - (newCounts[a.id] ?? 0));

  return (
    <Card>
      <CardHeader title={`Membres (${members.length})`} action={<Link href="/cercador">Veure tots</Link>} />
      <CardBody className="grid grid-cols-3 gap-x-2 gap-y-2.5">
        {sorted.slice(0, 12).map((m) => {
          const n = newCounts[m.id] ?? 0;
          return (
            <div key={m.id} className="min-w-0 text-center text-xs">
              <span className="relative inline-block">
                <MemberAvatar member={m} size="md" />
                {n > 0 ? (
                  <span
                    className="absolute -top-2 -right-2.5 flex items-center gap-0.5 border border-sorli-800 bg-sorli-500 px-1 text-[10px] leading-[16px] font-bold text-white shadow-sm"
                  title={`${n} ${n === 1 ? "publicació nova" : "publicacions noves"}`}
                >
                    <BellIcon className="size-[11px]" strokeWidth={2.5} />
                    {n}
                  </span>
                ) : null}
              </span>
              <Link href={`/perfil/${m.username}`} className={`mt-0.5 block truncate ${n > 0 ? "font-bold" : ""}`}>
                {m.display_name.split(" ")[0]}
              </Link>
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
