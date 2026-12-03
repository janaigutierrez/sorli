"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * "Carrega'n més": navega a la mateixa pàgina amb més elements (?mostra=N)
 * SENSE tornar a dalt de tot, així la llista creix per sota.
 */
export function LoadMoreLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.push(href, { scroll: false }))}
      className="block w-full border border-linia bg-paper py-2 text-center text-sm font-bold text-sorli-700 hover:bg-sorli-50 disabled:opacity-60"
    >
      {pending ? "Carregant…" : children}
    </button>
  );
}
