"use client";

import { Maximize, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const MIN = 0.25;
const MAX = 8;
const STEP = 1.25;
const clamp = (s: number) => Math.min(MAX, Math.max(MIN, s));

/** Click any local image in the article to open it full screen with zoom (+ / − / wheel) and drag-to-pan. */
export default function ImageZoom() {
  const [img, setImg] = useState<{ src: string; alt: string } | null>(null);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const moved = useRef(false); // a drag that ends on the backdrop is not a click to close
  const closeRef = useRef<HTMLButtonElement>(null);

  const zoom = (factor: number) => setScale((s) => clamp(s * factor));
  const reset = () => {
    setScale(1);
    setPos({ x: 0, y: 0 });
  };
  const close = () => setImg(null);

  // Open on click of an article image (delegated, so server-rendered markdown needs no wrapper).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLImageElement) || !t.closest("article .prose")) return;
      const src = t.currentSrc || t.src;
      if (new URL(src).origin !== location.origin) return; // badges and other external images
      e.preventDefault(); // diagrams are wrapped in a link to the raw SVG
      setScale(1);
      setPos({ x: 0, y: 0 });
      setImg({ src, alt: t.alt });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!img) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImg(null);
      else if (e.key === "+" || e.key === "=") setScale((s) => clamp(s * STEP));
      else if (e.key === "-" || e.key === "_") setScale((s) => clamp(s / STEP));
      else if (e.key === "0") {
        setScale(1);
        setPos({ x: 0, y: 0 });
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
    };
  }, [img]);

  if (!img) return null;

  const btn =
    "rounded-md p-2 text-neutral-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-40";

  return (
    <div role="dialog" aria-modal="true" aria-label={img.alt || "Image viewer"} className="fixed inset-0 z-[60] bg-black/85">
      <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-white/10 bg-neutral-900/90 p-1 shadow-xl">
        <button type="button" className={btn} onClick={() => zoom(1 / STEP)} disabled={scale <= MIN} aria-label="Zoom out" title="Zoom out (−)">
          <Minus className="size-4" />
        </button>
        <button type="button" className={`${btn} w-16 text-sm tabular-nums`} onClick={reset} aria-label="Reset zoom" title="Reset (0)">
          {Math.round(scale * 100)}%
        </button>
        <button type="button" className={btn} onClick={() => zoom(STEP)} disabled={scale >= MAX} aria-label="Zoom in" title="Zoom in (+)">
          <Plus className="size-4" />
        </button>
        <a href={img.src} target="_blank" rel="noopener" className={btn} aria-label="Open original" title="Open original">
          <Maximize className="size-4" />
        </a>
        <button ref={closeRef} type="button" className={btn} onClick={close} aria-label="Close viewer" title="Close (Esc)">
          <X className="size-4" />
        </button>
      </div>

      <div
        className={`flex h-full w-full touch-none items-center justify-center overflow-hidden select-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        onClick={(e) => e.target === e.currentTarget && !moved.current && close()}
        onWheel={(e) => zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1)}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget && !(e.target instanceof HTMLImageElement)) return;
          drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
          moved.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 3) moved.current = true;
          setPos({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img.src}
          alt={img.alt}
          draggable={false}
          className={`max-h-[85vh] max-w-[92vw] rounded ${dragging ? "" : "transition-transform duration-150 ease-out"}`}
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }}
        />
      </div>
    </div>
  );
}
