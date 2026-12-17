import { useEffect, useRef } from "react";

export function Waveform({ analyser, live }: { analyser: AnalyserNode | null; live: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const buffer = new Uint8Array(analyser?.fftSize ?? 1024);
    let frame = 0;

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      const nextWidth = Math.max(1, Math.floor(width * ratio));
      const nextHeight = Math.max(1, Math.floor(height * ratio));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.beginPath();
      context.strokeStyle = live ? "#E07A3D" : "#E6D8C8";
      context.lineWidth = 2.5;
      context.lineJoin = "round";
      context.lineCap = "round";

      const count = analyser && live ? buffer.length : 48;
      if (analyser && live) analyser.getByteTimeDomainData(buffer);
      for (let index = 0; index < count; index++) {
        const x = (index / (count - 1)) * width;
        const sample = analyser && live ? buffer[index] / 128 - 1 : Math.sin(index / 4.5) * 0.08;
        const y = height / 2 + sample * height * 0.42;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [analyser, live]);

  return <canvas ref={canvasRef} className="h-[76px] w-full" aria-hidden="true" />;
}
