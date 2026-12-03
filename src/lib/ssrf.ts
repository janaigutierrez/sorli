import { isIP } from "node:net";

/**
 * Protecció SSRF: el servidor de Sorli NO ha de poder descarregar res
 * d'adreces internes (xarxa local, metadades del núvol, localhost…),
 * encara que algú li passi una URL que hi apunti.
 */
export function isPrivateIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || // "aquesta xarxa"
      a === 10 ||
      a === 127 || // localhost
      (a === 100 && b >= 64 && b <= 127) || // CGNAT
      (a === 169 && b === 254) || // link-local (metadades del núvol!)
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // multicast i reservades
    );
  }
  if (v === 6) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return (
      x.startsWith("fc") || x.startsWith("fd") || // únic-local
      x.startsWith("fe8") || x.startsWith("fe9") || x.startsWith("fea") || x.startsWith("feb") || // link-local
      x.startsWith("ff") // multicast
    );
  }
  return true; // si no és una IP vàlida, no ens hi arrisquem
}

/** Només http(s), sense credencials a la URL i sense ports estranys. */
export function isAllowedExternalUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (url.port && !["80", "443"].includes(url.port)) return null;
  if (url.hostname === "localhost" || url.hostname.endsWith(".local") || url.hostname.endsWith(".internal")) return null;
  if (isIP(url.hostname.replace(/^\[|\]$/g, "")) && isPrivateIp(url.hostname.replace(/^\[|\]$/g, ""))) return null;
  return url;
}
