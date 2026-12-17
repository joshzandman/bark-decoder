import { useEffect, useRef, useState } from "react";

export function PhotoCrop({
  file,
  onCancel,
  onSave,
}: {
  file: File;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const next = new Image();
    next.onload = () => setImage(next);
    next.onerror = () => setFailed(true);
    next.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const size = canvas.width;
    context.clearRect(0, 0, size, size);
    context.fillStyle = "#EFE4D4";
    context.fillRect(0, 0, size, size);
    const placed = placement(image, size, zoom, offset);
    context.drawImage(image, placed.x, placed.y, placed.width, placed.height);
  }, [image, offset, zoom]);

  function moveTo(clientX: number, clientY: number): void {
    const canvas = canvasRef.current;
    const current = drag.current;
    if (!canvas || !current || !image) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const next = clampOffset(image, canvas.width, zoom, {
      x: current.ox + (clientX - current.x) * scale,
      y: current.oy + (clientY - current.y) * scale,
    });
    setOffset(next);
  }

  async function save(): Promise<void> {
    if (!image) return;
    const output = document.createElement("canvas");
    output.width = 512;
    output.height = 512;
    const context = output.getContext("2d");
    if (!context) return;
    const placed = placement(image, 512, zoom, offset);
    context.drawImage(image, placed.x, placed.y, placed.width, placed.height);
    const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, "image/jpeg", 0.85));
    if (blob) onSave(blob);
  }

  if (failed) {
    return (
      <div className="rounded-3xl bg-paper px-4 py-4 text-sm text-ink-soft">
        Couldn't read that photo.
        <button type="button" className="mt-3 block min-h-11 font-semibold text-ink" onClick={onCancel}>
          Choose another
        </button>
      </div>
    );
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={512}
        height={512}
        className="aspect-square w-full touch-none rounded-3xl bg-paper-deep"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
        }}
        onPointerMove={(event) => moveTo(event.clientX, event.clientY)}
        onPointerUp={() => {
          drag.current = null;
        }}
      />
      <label className="mt-3 block text-sm text-ink-soft">
        Zoom
        <input
          className="mt-1 w-full accent-terracotta"
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(event) => {
            const nextZoom = Number(event.target.value);
            setZoom(nextZoom);
            if (image) setOffset((current) => clampOffset(image, 512, nextZoom, current));
          }}
        />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="min-h-11 rounded-full border border-line text-sm font-semibold" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="min-h-11 rounded-full bg-terracotta text-sm font-semibold text-white"
          onClick={() => void save()}
        >
          Use photo
        </button>
      </div>
    </div>
  );
}

function placement(image: HTMLImageElement, size: number, zoom: number, offset: { x: number; y: number }) {
  const cover = Math.max(size / image.width, size / image.height) * zoom;
  const width = image.width * cover;
  const height = image.height * cover;
  const clamped = clampOffset(image, size, zoom, offset);
  return {
    x: (size - width) / 2 + clamped.x,
    y: (size - height) / 2 + clamped.y,
    width,
    height,
  };
}

function clampOffset(image: HTMLImageElement, size: number, zoom: number, offset: { x: number; y: number }) {
  const cover = Math.max(size / image.width, size / image.height) * zoom;
  const spareX = Math.max(0, (image.width * cover - size) / 2);
  const spareY = Math.max(0, (image.height * cover - size) / 2);
  return {
    x: Math.min(spareX, Math.max(-spareX, offset.x)),
    y: Math.min(spareY, Math.max(-spareY, offset.y)),
  };
}
