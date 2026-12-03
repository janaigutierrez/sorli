"use client";

import { useState } from "react";
import { mediaUrl, thumbPath } from "@/lib/media";

/**
 * Miniatura d'una foto privada. Si la foto és antiga i no en té, fa servir
 * la versió gran (les fotos d'abans de les miniatures continuen funcionant).
 */
export function ThumbImage({ path, className }: { path: string; className?: string }) {
  const [useFull, setUseFull] = useState(false);
  const src = mediaUrl("photos", useFull ? path : thumbPath(path))!;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imatge privada servida via /media
    <img src={src} alt="" loading="lazy" className={className} onError={() => !useFull && setUseFull(true)} />
  );
}
