"use client";

import { useCallback, useEffect, useState } from "react";
import { mediaUrl } from "@/lib/media";

const KEY = "sorli-banner-tancat";
const MARGIN = 8;

type Props = {
  imagePath: string;
  linkUrl: string | null;
  altText: string | null;
  intervalSeconds: number;
  /** Si el banner canvia, es torna a mostrar encara que l'hagis tancat. */
  version: string;
};

/** Mida del banner segons la pantalla (ha de coincidir amb les classes de sota). */
function bannerSize() {
  const wide = window.innerWidth >= 640;
  return { w: wide ? 220 : 150, h: wide ? 290 : 210 };
}

/** Punt aleatori de la pantalla on el banner hi càpiga sencer (i es pugui tancar). */
function randomSpot() {
  const { w, h } = bannerSize();
  const maxX = Math.max(MARGIN, window.innerWidth - w - MARGIN);
  const maxY = Math.max(MARGIN + 42, window.innerHeight - h - MARGIN);
  return {
    left: Math.round(MARGIN + Math.random() * (maxX - MARGIN)),
    top: Math.round(MARGIN + 42 + Math.random() * (maxY - MARGIN - 42)), // per sota de la capçalera
  };
}

/**
 * "Anunci" a l'estil de les xarxes de l'època, per trolejar:
 * apareix a un PUNT ALEATORI de la pantalla, es tanca amb ✕ i torna a
 * sortir passats `intervalSeconds` segons (en un altre lloc).
 * No apareix mentre estàs escrivint.
 */
export function SiteBanner({ imagePath, linkUrl, altText, intervalSeconds, version }: Props) {
  const [spot, setSpot] = useState<{ top: number; left: number } | null>(null);

  const shouldShow = useCallback(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; v: string } | null;
      if (!saved || saved.v !== version) return true;
      return Date.now() - saved.at >= intervalSeconds * 1000;
    } catch {
      return true;
    }
  }, [intervalSeconds, version]);

  useEffect(() => {
    function check() {
      if (spot) return;
      const typing = document.activeElement?.matches("textarea, input, select, [contenteditable='true']");
      if (!typing && shouldShow()) setSpot(randomSpot());
    }
    const first = setTimeout(check, 3000); // deixa carregar la pàgina primer
    const every = setInterval(check, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [shouldShow, spot]);

  // Si la finestra canvia de mida, que no quedi fora de la pantalla.
  useEffect(() => {
    if (!spot) return;
    const onResize = () => setSpot(randomSpot());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [spot]);

  function close() {
    setSpot(null);
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), v: version }));
    } catch {
      /* navegació privada: només es tanca fins a recarregar */
    }
  }

  if (!spot) return null;
  const img = (
    // eslint-disable-next-line @next/next/no-img-element -- imatge privada servida via /media
    <img
      src={mediaUrl("photos", imagePath)!}
      alt={altText ?? "Publicitat"}
      className="block max-h-[184px] w-full object-contain sm:max-h-[264px]"
    />
  );

  return (
    <aside
      aria-label="Publicitat"
      style={{ top: spot.top, left: spot.left }}
      className="fixed z-30 w-[150px] border border-linia bg-paper shadow-[0_3px_12px_rgba(0,0,0,.3)] sm:w-[220px]"
    >
      <div className="flex items-center justify-between border-b border-linia-suau bg-[#f2f5f5] px-1.5 py-0.5">
        <span className="text-[10px] font-bold tracking-wide text-tinta-suau uppercase">Publicitat</span>
        <button
          type="button"
          onClick={close}
          className="px-1 text-xs font-bold text-tinta-suau hover:text-tinta"
          aria-label="Tanca la publicitat"
        >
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
