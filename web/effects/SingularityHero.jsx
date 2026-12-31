// ── Sign-in hero: interactive binary black hole with a live lensing readout ──
import React, { useRef, useState } from "react";
import { useEffectsSettings } from "./EffectsContext.jsx";
import { useSingularity } from "./singularity/useSingularity.js";

const CENTRE = (w) => (w < 768 ? { x: 0.5, y: 0.5 } : { x: 0.48, y: 0.5 });
const CORE = (w) => (w < 768 ? 0.12 : 0.11);

export function SingularityHero() {
  const { palette, motion } = useEffectsSettings();
  const canvasRef = useRef(null);
  const [readout, setReadout] = useState(null);
  useSingularity(canvasRef, {
    palette,
    motion,
    anchor: CENTRE,
    coreRatio: CORE,
    pointerMode: "deflect",
    onReadout: setReadout,
  });

  return (
    <div className="void-hero">
      <canvas
        ref={canvasRef}
        className="void-hero__canvas"
        role="img"
        aria-label="Animated binary black hole bending the light of a background star"
      />
      <dl className="void-hud" aria-hidden="true">
        <div>
          <dt>Companion orbit</dt>
          <dd>{readout ? readout.companionPeriod.toFixed(1) : "12.6"} s</dd>
        </div>
        <div>
          <dt>Umbra-1 magnification</dt>
          <dd>{readout ? readout.magnification.toFixed(2) : "1.00"}×</dd>
        </div>
        <div>
          <dt>Second image</dt>
          <dd className={readout?.occulted ? "is-alert" : ""}>{readout?.occulted ? "Swallowed" : "Visible"}</dd>
        </div>
      </dl>
      <p className="void-hero__tip" aria-hidden="true">
        Move to bend the starlight · click to pulse
      </p>
    </div>
  );
}
