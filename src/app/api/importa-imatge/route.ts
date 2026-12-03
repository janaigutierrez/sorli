import { lookup } from "node:dns/promises";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { isAllowedExternalUrl, isPrivateIp } from "@/lib/ssrf";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const error = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });

/**
 * Descarrega una imatge d'una URL externa i la retorna al navegador del
 * membre, que la comprimeix i la puja com qualsevol altra foto.
 * (Així la foto queda guardada a Sorli i no desapareix si l'original s'esborra.)
 *
 * Seguretat: només membres actius, només imatges, màx. 10 MB, i mai
 * adreces internes (comprovat a cada redirecció).
 */
export async function GET(request: NextRequest) {
  const me = await getCurrentProfile();
  if (!me || me.status !== "active") return error("Cal iniciar sessió.", 401);

  let current = isAllowedExternalUrl(request.nextUrl.searchParams.get("url") ?? "");
  if (!current) return error("Aquesta adreça no és vàlida.");

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    // Resolem el domini i rebutgem qualsevol IP interna.
    try {
      const addrs = await lookup(current.hostname, { all: true });
      if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) {
        return error("Aquesta adreça no és vàlida.");
      }
    } catch {
      return error("No s'ha trobat aquest lloc web.");
    }

    let res: Response;
    try {
      res = await fetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(8000),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; Sorli/1.0)", Accept: "image/*" },
      });
    } catch {
      return error("No s'ha pogut descarregar la imatge.");
    }

    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      current = next ? isAllowedExternalUrl(new URL(next, current).toString()) : null;
      if (!current) return error("Aquesta adreça no és vàlida.");
      continue;
    }
    if (!res.ok || !res.body) return error("No s'ha pogut descarregar la imatge.");

    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!TYPES.has(type)) return error("Aquest enllaç no és una imatge (JPG, PNG, WebP o GIF).");
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return error("La imatge és massa gran (màx. 10 MB).");

    // Llegim amb límit (el content-length pot mentir).
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return error("La imatge és massa gran (màx. 10 MB).");
      }
      chunks.push(value);
    }

    return new NextResponse(Buffer.concat(chunks), {
      headers: { "Content-Type": type, "Cache-Control": "private, no-store" },
    });
  }
  return error("Massa redireccions.");
}
