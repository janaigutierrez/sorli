"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Notice } from "@/components/ui/form";
import { ACCEPTED_IMAGES, fileFromUrl } from "@/lib/images";
import { cn } from "@/lib/cn";

type Tab = "dispositiu" | "enganxa" | "url";

/** Imatges del porta-retalls (Ctrl+V) d'un esdeveniment paste. */
export function imagesFromClipboard(e: ClipboardEvent | React.ClipboardEvent) {
  return [...(e.clipboardData?.files ?? [])].filter((f) => ACCEPTED_IMAGES.split(",").includes(f.type));
}

/**
 * Modal per afegir fotos: des del dispositiu (o arrossegant-les), enganxant
 * (Ctrl+V) o des d'una URL. No puja res: retorna els fitxers amb `onAdd`.
 */
export function ImagePickerDialog({
  open,
  onClose,
  onAdd,
  max,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (files: File[]) => void;
  /** Quantes en queden per afegir. */
  max: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>("dispositiu");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setError(null);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Ctrl+V mentre el modal és obert, sigui quina sigui la pestanya.
  useEffect(() => {
    if (!open) return;
    function onPaste(e: ClipboardEvent) {
      const files = imagesFromClipboard(e);
      if (files.length) {
        e.preventDefault();
        add(files);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  function add(files: File[]) {
    const valid = files.filter((f) => ACCEPTED_IMAGES.split(",").includes(f.type));
    if (valid.length === 0) return setError("Només s'accepten imatges JPG, PNG, WebP o GIF.");
    onAdd(valid.slice(0, max));
    onClose();
  }

  async function fromUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    try {
      add([await fileFromUrl(url)]);
      setUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No s'ha pogut descarregar la imatge.");
    } finally {
      setLoading(false);
    }
  }

  const tabs: [Tab, string][] = [
    ["dispositiu", "📁 Del dispositiu"],
    ["enganxa", "📋 Enganxa"],
    ["url", "🔗 Des d'una URL"],
  ];

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="Afegeix fotos"
      className="m-auto w-[min(460px,calc(100vw-24px))] border border-linia bg-paper p-0 text-tinta shadow-[0_6px_24px_rgba(0,0,0,.35)] backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between bg-capcalera px-3 py-2 text-white">
        <b>Afegeix fotos</b>
        <button type="button" onClick={onClose} className="text-sm font-bold hover:text-sorli-100" aria-label="Tanca">
          ✕
        </button>
      </div>

      <div role="tablist" className="flex border-b border-linia bg-[#f2f5f5] px-2 pt-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setError(null);
            }}
            className={cn(
              "-mb-px border border-b-0 px-2.5 py-1 text-xs font-bold sm:text-sm",
              tab === id ? "border-linia bg-paper text-tinta" : "border-transparent text-sorli-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3 p-3">
        {error ? <Notice tone="error">{error}</Notice> : null}

        {tab === "dispositiu" ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              add([...e.dataTransfer.files]);
            }}
            className={cn(
              "flex flex-col items-center gap-2 border-2 border-dashed p-6 text-center",
              dragging ? "border-sorli-500 bg-sorli-50" : "border-linia",
            )}
          >
            <p className="text-3xl">🖼️</p>
            <p className="text-sm text-tinta-suau">Arrossega-hi les fotos o</p>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_IMAGES}
              multiple
              className="sr-only"
              aria-label="Tria fotos"
              onChange={(e) => {
                add([...(e.target.files ?? [])]);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileInput.current?.click()}>Tria fotos</Button>
            <p className="text-xs text-tinta-suau">Pots afegir-ne {max} més.</p>
          </div>
        ) : null}

        {tab === "enganxa" ? (
          <div className="flex flex-col items-center gap-2 border-2 border-dashed border-linia p-6 text-center">
            <p className="text-3xl">📋</p>
            <p className="text-sm">
              Copia una imatge (d&apos;una web, d&apos;una captura…) i prem <kbd className="border border-linia bg-fons px-1">Ctrl</kbd>+
              <kbd className="border border-linia bg-fons px-1">V</kbd> aquí.
            </p>
            <p className="text-xs text-tinta-suau">
              Al mòbil, si no funciona, desa la imatge i fes servir «Del dispositiu».
            </p>
          </div>
        ) : null}

        {tab === "url" ? (
          <form onSubmit={fromUrl} className="space-y-2">
            <label htmlFor="img-url" className="block text-sm font-bold text-tinta-suau">
              Adreça de la imatge
            </label>
            <div className="flex gap-2">
              <Input
                id="img-url"
                type="url"
                inputMode="url"
                placeholder="https://…/foto.jpg"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                autoFocus
              />
              <Button type="submit" disabled={loading || !url.trim()}>
                {loading ? "Baixant…" : "Afegeix"}
              </Button>
            </div>
            <p className="text-xs text-tinta-suau">
              Ha de ser l&apos;enllaç directe a la imatge (clic dret → «Copia l&apos;adreça de la imatge»). Es guarda una
              còpia a Sorli.
            </p>
          </form>
        ) : null}
      </div>
    </dialog>
  );
}
