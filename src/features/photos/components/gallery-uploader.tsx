"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/form";
import { ImagePickerDialog } from "@/components/ui/image-picker-dialog";
import { discardUploads, uploadImage } from "@/lib/images";
import { addGalleryPhotos } from "../actions";

const MAX = 20;

export function GalleryUploader({ userId }: { userId: string }) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(files: File[]) {
    setError(null);
    startTransition(async () => {
      const uploaded: string[] = [];
      try {
        for (const [i, file] of files.entries()) {
          setStatus(`Pujant ${i + 1}/${files.length}…`);
          uploaded.push(await uploadImage(file, { bucket: "photos", userId, thumb: true }));
        }
        const res = await addGalleryPhotos(uploaded);
        if (!res.ok) throw new Error(res.error);
        router.refresh();
      } catch (err) {
        await discardUploads("photos", uploaded);
        setError(err instanceof Error ? err.message : "No s'han pogut pujar les fotos.");
      } finally {
        setStatus(null);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={pending} onClick={() => setPickerOpen(true)}>
        📷 Puja fotos
      </Button>
      {status ? <span className="text-xs text-tinta-suau">{status}</span> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <ImagePickerDialog open={pickerOpen} onClose={() => setPickerOpen(false)} onAdd={upload} max={MAX} />
    </div>
  );
}
