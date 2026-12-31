// ── useSingularity: mounts the scene on a canvas and owns its animation lifecycle ──
// Handles device pixel ratio, resizing, pointer input, the "umbra:pulse" event,
// pausing in hidden tabs and a single static frame when motion is off.
import { useEffect, useRef } from "react";
import { createSingularityScene } from "./singularityScene.js";

export function useSingularity(canvasRef, { palette, motion, anchor, coreRatio, pointerMode, onReadout }) {
  const sceneRef = useRef(null);
  const ctxRef = useRef(null);
  const motionRef = useRef(motion);
  const readoutRef = useRef(onReadout);
  readoutRef.current = onReadout;

  // ── Scene creation, sizing and input ──
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const scene = createSingularityScene({ anchor, coreRatio, pointerMode });
    scene.init(palette);
    sceneRef.current = scene;
    ctxRef.current = ctx;
    const box = canvas.parentElement;
    let pointer = null;
    let raf = 0;
    let last = 0;
    let readAt = 0;
    let timer = 0;

    const fit = () => {
      const r = box.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.resize(w, h);
      if (!motionRef.current) scene.draw(ctx);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      scene.step(last ? now - last : 16, pointer);
      last = now;
      scene.draw(ctx);
      if (readoutRef.current && now - readAt > 250) {
        readAt = now;
        readoutRef.current({ ...scene.readout });
      }
    };
    const start = () => {
      if (raf || !motionRef.current || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e) => {
      pointer = local(e);
    };
    const onLeave = (e) => {
      if (!e.relatedTarget) pointer = null;
    };
    const onDown = (e) => {
      const p = local(e);
      scene.pulse(p.x, p.y);
      if (!motionRef.current) scene.draw(ctx);
    };
    const onPulse = () => scene.pulse();
    const onVisibility = () => (document.hidden ? stop() : start());
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(fit, 120);
    });

    fit();
    observer.observe(box);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerout", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("umbra:pulse", onPulse);
    document.addEventListener("visibilitychange", onVisibility);
    sceneRef.current.start = start;
    sceneRef.current.stop = stop;
    start();

    return () => {
      stop();
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("umbra:pulse", onPulse);
      document.removeEventListener("visibilitychange", onVisibility);
      sceneRef.current = null;
    };
  }, []);

  // ── Live settings: palette, anchor and motion ──
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setPalette(palette);
    if (!motionRef.current) scene.draw(ctxRef.current);
  }, [palette]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setAnchor(anchor, !motionRef.current);
    if (!motionRef.current) scene.draw(ctxRef.current);
  }, [anchor]);

  useEffect(() => {
    motionRef.current = motion;
    const scene = sceneRef.current;
    if (!scene) return;
    if (motion) scene.start();
    else {
      scene.stop();
      scene.draw(ctxRef.current);
    }
  }, [motion]);

  return sceneRef;
}
