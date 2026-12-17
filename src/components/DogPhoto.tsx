import { useEffect, useState } from "react";
import { getBlob } from "../storage/db.ts";

export function DogPhoto({ photoId, name, className }: { photoId: string | null; name: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photoId) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    void getBlob(photoId).then((blob) => {
      if (!blob || cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [photoId]);

  if (url) return <img src={url} alt="" className={className ?? "size-14 rounded-2xl object-cover"} />;
  return (
    <span
      className={`grid place-items-center bg-terracotta font-display text-xl text-white ${className ?? "size-14 rounded-2xl"}`}
      aria-hidden="true"
    >
      {name.slice(0, 1).toUpperCase() || "D"}
    </span>
  );
}
