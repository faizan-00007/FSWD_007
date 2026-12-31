// ── Ambient singularity behind the console, with a full-screen "observe the void" focus mode ──
import React, { useEffect, useRef } from "react";
import { useEffectsSettings } from "./EffectsContext.jsx";
import { useSingularity } from "./singularity/useSingularity.js";

const AMBIENT = (w) => (w < 768 ? { x: 0.7, y: 0.12 } : { x: 0.82, y: 0.3 });
const FOCUSED = () => ({ x: 0.5, y: 0.5 });
const CORE = (w, h) => (w < 768 ? 0.1 : Math.min(w, h) < 700 ? 0.09 : 0.085);

export function SingularityBackdrop() {
  const { palette, motion, focus, setFocus } = useEffectsSettings();
  const canvasRef = useRef(null);
  const closeRef = useRef(null);
  useSingularity(canvasRef, {
    palette,
    motion,
    anchor: focus ? FOCUSED : AMBIENT,
    coreRatio: CORE,
    pointerMode: focus ? "deflect" : "lean",
  });

  useEffect(() => {
    if (focus) closeRef.current?.focus();
  }, [focus]);

  return (
    <div
      className={"void-backdrop" + (focus ? " is-focused" : "")}
      aria-hidden={focus ? undefined : true}
      role={focus ? "dialog" : undefined}
      aria-label={focus ? "Singularity focus view" : undefined}
    >
      <canvas ref={canvasRef} className="void-backdrop__canvas" />
      {focus && (
        <div className="void-backdrop__hint">
          <span>Click the void to send a gravitational pulse</span>
          <button ref={closeRef} type="button" className="void-chip" onClick={() => setFocus(false)}>
            Return to console (Esc)
          </button>
        </div>
      )}
    </div>
  );
}
