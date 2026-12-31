// ── Effects context: palette, motion preference and focus mode shared by every view ──
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { PALETTES, DEFAULT_PALETTE } from "./singularity/palettes.js";

const EffectsContext = createContext(null);

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function EffectsProvider({ children }) {
  const [palette, setPalette] = useState(() =>
    PALETTES[localStorage.umbraPalette] ? localStorage.umbraPalette : DEFAULT_PALETTE,
  );
  const [motion, setMotion] = useState(() =>
    localStorage.umbraMotion ? localStorage.umbraMotion === "on" : !prefersReducedMotion(),
  );
  const [focus, setFocus] = useState(false);

  // ── Persist preferences and expose them to CSS ──
  useEffect(() => {
    localStorage.umbraPalette = palette;
    document.documentElement.dataset.void = palette;
  }, [palette]);
  useEffect(() => {
    localStorage.umbraMotion = motion ? "on" : "off";
    document.documentElement.dataset.motion = motion ? "on" : "off";
  }, [motion]);
  useEffect(() => {
    if (!focus) return undefined;
    const onKey = (e) => e.key === "Escape" && setFocus(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  // ── Theme switch: circular reveal from the chosen swatch when the browser supports it ──
  const choosePalette = useCallback(
    (id, origin) => {
      if (!PALETTES[id] || id === palette) return;
      const root = document.documentElement;
      if (!motion || typeof document.startViewTransition !== "function") {
        setPalette(id);
        return;
      }
      root.style.setProperty("--vt-x", (origin?.x ?? window.innerWidth / 2) + "px");
      root.style.setProperty("--vt-y", (origin?.y ?? window.innerHeight / 2) + "px");
      document.startViewTransition(() => {
        root.dataset.void = id;
        flushSync(() => setPalette(id));
      });
    },
    [motion, palette],
  );

  const value = useMemo(
    () => ({
      palette,
      setPalette: choosePalette,
      motion,
      toggleMotion: () => setMotion((m) => !m),
      focus,
      setFocus,
    }),
    [palette, choosePalette, motion, focus],
  );
  return <EffectsContext.Provider value={value}>{children}</EffectsContext.Provider>;
}

export const useEffectsSettings = () => useContext(EffectsContext);
