import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { colorIndexes, indexAtRotation, targetRotation } from "@/game/wheel-math";

export type WheelHandle = {
  spinTo: (index: number, durationMs: number, turns: number) => Promise<void>;
};

type Slice = { fill: string; text: string };

const FALLBACK: Slice[] = [
  { fill: "#e25c38", text: "#f3eadf" },
  { fill: "#f3eadf", text: "#1c1612" },
  { fill: "#2c6b58", text: "#f3eadf" },
  { fill: "#d4a24a", text: "#1c1612" },
];

function readPalette(): { slices: Slice[]; ink: string; gold: string; cream: string } {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const cream = get("--color-cream", "#f3eadf");
  const ink = get("--color-ink", "#1c1612");
  const gold = get("--color-gold", "#d4a24a");
  return {
    cream,
    ink,
    gold,
    slices: [
      { fill: get("--color-coral", FALLBACK[0]!.fill), text: cream },
      { fill: cream, text: ink },
      { fill: get("--color-jade", FALLBACK[2]!.fill), text: cream },
      { fill: gold, text: ink },
    ],
  };
}

function shorten(name: string, max: number): string {
  const clean = name.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

type Props = {
  ref?: Ref<WheelHandle>;
  names: string[];
  nudge: number;
  onCross?: (index: number) => void;
};

export function Wheel({ ref, names, nudge, onCross }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef(0);
  const namesRef = useRef(names);
  const onCrossRef = useRef(onCross);
  const rafRef = useRef(0);
  const spinToken = useRef(0);

  namesRef.current = names;
  onCrossRef.current = onCross;

  const draw = (rotation: number) => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const labels = namesRef.current;
    const count = labels.length;
    if (count === 0) return;
    const css = wrap.clientWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.max(1, Math.floor(css * dpr));
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { slices, ink, gold, cream } = readPalette();
    const colors = colorIndexes(count, slices.length);
    const radius = size * 0.46;
    const cx = size / 2;
    const cy = size / 2;
    const seg = (Math.PI * 2) / count;
    const highlight = indexAtRotation(rotation, count);

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    for (let i = 0; i < count; i++) {
      const slice = slices[colors[i]!] ?? slices[0]!;
      const start = i * seg - Math.PI / 2 - seg / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, start + seg);
      ctx.closePath();
      ctx.fillStyle = slice.fill;
      ctx.fill();
      if (i === highlight) {
        ctx.strokeStyle = cream;
        ctx.lineWidth = Math.max(2, size * 0.012);
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(start + seg / 2);
      const world = start + seg / 2 + rotation;
      const upper = Math.sin(world) < 0.12;
      ctx.fillStyle = slice.text;
      const fontPx = Math.max(12, size * (count > 8 ? 0.038 : count > 5 ? 0.044 : 0.05));
      ctx.font = `700 ${fontPx}px "Be Vietnam Pro", sans-serif`;
      ctx.textBaseline = "middle";
      const label = shorten(labels[i] ?? "", count > 8 ? 9 : 12);
      if (upper) {
        ctx.textAlign = "right";
        ctx.fillText(label, radius * 0.9, 0);
      } else {
        ctx.rotate(Math.PI);
        ctx.textAlign = "left";
        ctx.fillText(label, -radius * 0.9, 0);
      }
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = gold;
    ctx.lineWidth = Math.max(6, size * 0.018);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.lineWidth = Math.max(3, size * 0.008);
    ctx.strokeStyle = gold;
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.font = `700 ${Math.max(11, size * 0.04)}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HỎI", cx, cy);
  };

  useEffect(() => {
    draw(rotationRef.current);
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(() => draw(rotationRef.current));
    observer.observe(wrap);
    const fonts = document.fonts;
    let cancel = false;
    void fonts?.ready.then(() => {
      if (!cancel) draw(rotationRef.current);
    });
    return () => {
      cancel = true;
      observer.disconnect();
    };
    // redraw when the roster changes; spin loop draws itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names]);

  useImperativeHandle(ref, () => ({
    spinTo(index: number, durationMs: number, turns: number) {
      const token = ++spinToken.current;
      cancelAnimationFrame(rafRef.current);
      const from = rotationRef.current;
      const count = Math.max(1, namesRef.current.length);
      const to = targetRotation(from, index, count, turns);
      const duration = Math.max(200, durationMs);
      const started = performance.now();
      let lastIndex = indexAtRotation(from, count);

      return new Promise<void>((resolve) => {
        const step = (now: number) => {
          if (spinToken.current !== token) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - started) / duration);
          const eased = 1 - (1 - t) ** 4;
          const rotation = from + (to - from) * eased;
          rotationRef.current = rotation;
          const current = indexAtRotation(rotation, count);
          if (current !== lastIndex) {
            lastIndex = current;
            onCrossRef.current?.(current);
          }
          draw(rotation);
          if (t < 1) {
            rafRef.current = requestAnimationFrame(step);
            return;
          }
          rotationRef.current = to;
          draw(to);
          resolve();
        };
        rafRef.current = requestAnimationFrame(step);
      });
    },
  }));

  useEffect(() => {
    return () => {
      spinToken.current += 1;
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const label =
    names.length > 0
      ? `Vòng quay tên. Đang chỉ ${names[indexAtRotation(rotationRef.current, names.length)] ?? names[0]}`
      : "Vòng quay tên";

  return (
    <div ref={wrapRef} className="wheel-shadow relative aspect-square w-full">
      <div
        key={nudge}
        className={`wheel-pin ${nudge > 0 ? "pin-nudge" : ""}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 34" className="h-full w-full">
          <path
            d="M14 33 2.5 8.5C1.4 6.2 3 3.2 5.6 3.2h16.8c2.6 0 4.2 3 3.1 5.3L14 33Z"
            className="fill-gold"
          />
          <circle cx="14" cy="10" r="2.4" className="fill-ink" />
        </svg>
      </div>
      <canvas ref={canvasRef} className="h-full w-full" role="img" aria-label={label} />
    </div>
  );
}
