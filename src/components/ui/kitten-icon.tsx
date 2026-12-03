import { cn } from "@/lib/cn";

/**
 * El gatet de Sorli: la icona del "M'agrada".
 * `filled`: fet servir quan ja t'agrada (cara plena, ulls tancats de content).
 */
export function KittenIcon({
  filled = false,
  className,
  title,
}: {
  filled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("inline-block size-[1.15em] shrink-0 align-[-0.2em]", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* orelles + cap */}
      <path
        d="M4.2 3.6 8.3 7.2a9.6 9.6 0 0 1 7.4 0l4.1-3.6c.5-.4 1.2 0 1.1.6l-.8 6.1A8.4 8.4 0 0 1 21 13c0 4.4-4 7.6-9 7.6S3 17.4 3 13c0-1 .2-1.9.9-2.7l-.8-6.1c-.1-.6.6-1 1.1-.6Z"
        fill={filled ? "#3db6a9" : "#ffffff"}
        stroke="#18645e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* interior de les orelles */}
      <path d="M5.3 5.9 7 7.5M18.7 5.9 17 7.5" stroke={filled ? "#d2f2ed" : "#a6e4db"} strokeWidth="1.2" strokeLinecap="round" />
      {/* ulls: oberts / tancats de felicitat */}
      {filled ? (
        <path d="M8 12.6q1.1-1.1 2.2 0M13.8 12.6q1.1-1.1 2.2 0" fill="none" stroke="#154340" strokeWidth="1.3" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="9.1" cy="12.3" r="1.1" fill="#154340" />
          <circle cx="14.9" cy="12.3" r="1.1" fill="#154340" />
        </>
      )}
      {/* nas, boca i bigotis */}
      <path d="M11.3 14.6h1.4L12 15.4Z" fill="#e58a9a" />
      <path d="M12 15.4q-.6 1-1.5.6M12 15.4q.6 1 1.5.6" fill="none" stroke="#154340" strokeWidth="1" strokeLinecap="round" />
      <path d="M2.8 14.2l3.6.4M2.9 16.4l3.5-.6M21.2 14.2l-3.6.4M21.1 16.4l-3.5-.6" stroke="#627170" strokeWidth=".9" strokeLinecap="round" />
    </svg>
  );
}
