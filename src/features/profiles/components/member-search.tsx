"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { SearchIcon } from "@/components/ui/icons";
import { mediaUrl } from "@/lib/media";
import { quickSearchMembers } from "../actions";
import type { ProfileSummary } from "../queries";

/**
 * Cercador de membres de la capçalera amb suggeriments mentre escrius.
 * ↑ ↓ per moure't, Enter per anar al perfil, Esc per tancar.
 * Al mòbil és una lupa que obre el camp.
 */
export function MemberSearch() {
  const router = useRouter();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProfileSummary[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, startTransition] = useTransition();

  // Cerca amb un petit retard per no fer una petició per lletra.
  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(() => {
      startTransition(async () => {
        const r = await quickSearchMembers(term);
        setResults(r);
        setActive(0);
        setOpen(true);
      });
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function go(m: ProfileSummary) {
    setOpen(false);
    setMobileOpen(false);
    setQ("");
    setResults([]);
    router.push(`/perfil/${m.username}`);
  }

  const shown = q.trim() ? results : [];

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="flex size-[30px] items-center justify-center text-white hover:bg-sorli-700 sm:hidden"
        aria-label="Cerca membres"
        onClick={() => {
          setMobileOpen((o) => !o);
          requestAnimationFrame(() => input.current?.focus());
        }}
      >
        <SearchIcon />
      </button>

      <div
        className={`${mobileOpen ? "fixed inset-x-0 top-[42px] z-40 border-b border-sorli-800 bg-sorli-600 p-2" : "hidden"} sm:static sm:block sm:border-0 sm:bg-transparent sm:p-0`}
      >
        <label htmlFor={`${listId}-q`} className="sr-only">
          Cerca membres
        </label>
        <input
          ref={input}
          id={`${listId}-q`}
          role="combobox"
          aria-expanded={open && shown.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Cerca membres"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (!e.target.value.trim()) setOpen(false);
          }}
          onFocus={() => shown.length && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, shown.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (shown[active]) go(shown[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
              setMobileOpen(false);
            }
          }}
          className="h-[26px] w-full border border-sorli-800 bg-white px-1.5 text-sm text-tinta placeholder:text-tinta-suau focus:outline-none sm:h-[22px] sm:w-48 md:w-56"
        />

        {open && q.trim() ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute top-full right-2 left-2 z-50 mt-0.5 border border-linia bg-paper text-tinta shadow-[0_3px_8px_rgba(0,0,0,.25)] sm:right-auto sm:left-0 sm:w-64"
          >
            {shown.length === 0 ? (
              <li className="px-3 py-2 text-sm text-tinta-suau">Cap membre amb «{q.trim()}»</li>
            ) : (
              shown.map((m, i) => (
                <li key={m.id} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(m)}
                    className={`flex w-full items-center gap-2 px-2 py-1.5 text-left ${i === active ? "bg-sorli-100" : ""}`}
                  >
                    <Avatar name={m.display_name} src={mediaUrl("avatars", m.avatar_path)} size="xs" />
                    <span className="min-w-0">
                      <b className="block truncate text-sm">{m.display_name}</b>
                      <span className="block truncate text-xs text-tinta-suau">@{m.username}</span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
