"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Label, Notice, Select } from "@/components/ui/form";
import { ImagePickerDialog } from "@/components/ui/image-picker-dialog";
import { discardUploads, uploadImage } from "@/lib/images";
import { mediaUrl } from "@/lib/media";
import { saveBanner } from "../actions";
import type { SiteBanner } from "../queries";

const INTERVALS = [1, 2, 5, 10, 15, 30, 60, 180, 1440];

export function BannerEditor({ banner, userId }: { banner: SiteBanner; userId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(mediaUrl("photos", banner.image_path));
  const [keepImage, setKeepImage] = useState(Boolean(banner.image_path));
  const [linkUrl, setLinkUrl] = useState(banner.link_url ?? "");
  const [altText, setAltText] = useState(banner.alt_text ?? "");
  const [intervalMin, setIntervalMin] = useState(String(banner.interval_minutes));
  const [active, setActive] = useState(banner.active);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      let uploaded: string | null = null;
      try {
        if (file) uploaded = await uploadImage(file, { bucket: "photos", userId, maxSide: 600, suffix: "banner" });
        const imagePath = uploaded ?? (keepImage ? banner.image_path : null);
        const res = await saveBanner({ imagePath, linkUrl, altText, intervalMinutes: Number(intervalMin), active });
        if (!res.ok) throw new Error(res.error);
        setFile(null);
        setMsg({ tone: "ok", text: "Banner desat. Els membres el veuran a la propera càrrega de pàgina." });
        router.refresh();
      } catch (err) {
        if (uploaded) await discardUploads("photos", [uploaded]);
        setMsg({ tone: "error", text: err instanceof Error ? err.message : "No s'ha pogut desar." });
      }
    });
  }

  return (
    <form onSubmit={save} className="grid gap-4 md:grid-cols-[220px_1fr]" noValidate>
      <div className="space-y-2">
        <p className="text-sm font-bold text-tinta-suau">Vista prèvia</p>
        <div className="border border-linia bg-paper">
          <div className="border-b border-linia-suau bg-[#f2f5f5] px-1.5 py-0.5 text-[10px] font-bold text-tinta-suau uppercase">
            Publicitat
          </div>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- previsualització
            <img src={preview} alt="" className="block w-full" />
          ) : (
            <p className="p-6 text-center text-xs text-tinta-suau">Sense imatge</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="secundari" size="sm" onClick={() => setPickerOpen(true)}>
            {preview ? "Canvia la imatge" : "Tria una imatge"}
          </Button>
          {preview ? (
            <Button
              variant="enllac"
              size="sm"
              onClick={() => {
                setFile(null);
                setPreview(null);
                setKeepImage(false);
                setActive(false);
              }}
            >
              Treu-la
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-sorli-500" />
          Banner actiu
        </label>
        <div>
          <Label htmlFor="b-int">Torna a sortir cada</Label>
          <Select id="b-int" value={intervalMin} onChange={(e) => setIntervalMin(e.target.value)} className="w-auto">
            {INTERVALS.map((m) => (
              <option key={m} value={m}>
                {m < 60 ? `${m} min` : m === 1440 ? "1 dia" : `${m / 60} h`}
              </option>
            ))}
          </Select>
          <p className="mt-0.5 text-xs text-tinta-suau">Després que algú el tanqui amb ✕.</p>
        </div>
        <Field label="Enllaç en clicar-lo (opcional)" name="link" type="url" placeholder="https://…" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
        <Field label="Text alternatiu (opcional)" name="alt" maxLength={200} value={altText} onChange={(e) => setAltText(e.target.value)} />
        <Button type="submit" disabled={pending}>
          {pending ? "Desant…" : "Desa el banner"}
        </Button>
      </div>

      <ImagePickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        max={1}
        onAdd={(files) => {
          const f = files[0];
          if (!f) return;
          setFile(f);
          setPreview(URL.createObjectURL(f));
          setKeepImage(false);
        }}
      />
    </form>
  );
}
