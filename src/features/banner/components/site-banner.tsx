"use client";

import { useCallback, useEffect, useState } from "react";
import { mediaUrl } from "@/lib/media";

const KEY = "sorli-banner-tancat";

type Props = {
  imagePath: string;
  linkUrl: string | null;
  altText: string | null;
  intervalMinutes: number;
  /** Si el banner canvia, es torna a mostrar encara que l'hagis tancat. */
  version: string;
};

/**
 * "Anunci" de la cantonada, a l'estil de les xarxes de l'època.
 * Es tanca amb ✕ i torna a sortir passats `intervalMinutes` minuts.
 * No apareix mentre estàs escrivint.
 */
export function SiteBanner({ imagePath, linkUrl, altText, intervalMinutes, version }: Props) {
  const [visible, setVisible] = useState(false);

  const shouldShow = useCallback(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; v: string } | null;
      if (!saved || saved.v !== version) return true;
      return Date.now() - saved.at >= intervalMinutes * 60_000;
    } catch {
      return true;
    }
  }, [intervalMinutes, version]);

  useEffect(() => {
    function check() {
      const typing = document.activeElement?.matches("textarea, input, [contenteditable='true']");
      if (!typing && shouldShow()) setVisible(true);
    }
    const first = setTimeout(check, 4000); // deixa carregar la pàgina primer
    const every = setInterval(check, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [shouldShow]);

  function close() {
    setVisible(false);
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), v: version }));
    } catch {
      /* navegació privada: només es tanca fins a recarregar */
    }
  }

  if (!visible) return null;
  const img = (
    // eslint-disable-next-line @next/next/no-img-element -- imatge privada servida via /media
    <img src={mediaUrl("photos", imagePath)!} alt={altText ?? "Publicitat"} className="block w-full" />
  );

  return (
    <aside
      aria-label="Publicitat"
      className="fixed right-2 bottom-2 z-30 w-[150px] border border-linia bg-paper shadow-[0_3px_12px_rgba(0,0,0,.3)] sm:right-4 sm:bottom-4 sm:w-[220px]"
    >
      <div className="flex items-center justify-between border-b border-linia-suau bg-[#f2f5f5] px-1.5 py-0.5">
        <span className="text-[10px] font-bold tracking-wide text-tinta-suau uppercase">Publicitat</span>
        <button type="button" onClick={close} className="px-1 text-xs font-bold text-tinta-suau hover:text-tinta" aria-label="Tanca la publicitat">
          ✕
        </button>
      </div>
      {linkUrl ? (
        <a href={linkUrl} target="_blank" rel="noopener noreferrer nofollow">
          {img}
        </a>
      ) : (
        img
      )}
    </aside>
  );
}
