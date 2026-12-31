// ── Effect controls: palette swatches, motion switch and the focus view ──
import React from "react";
import { useEffectsSettings } from "./EffectsContext.jsx";
import { PALETTES, PALETTE_IDS } from "./singularity/palettes.js";

export function VoidControls({ showFocus = true }) {
  const { palette, setPalette, motion, toggleMotion, setFocus } = useEffectsSettings();
  const pick = (id) => (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPalette(id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  return (
    <div className="void-controls" role="group" aria-label="Visual theme">
      <span className="void-controls__name" aria-live="polite">
        {PALETTES[palette].label}
      </span>
      {PALETTE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className="void-dot"
          style={{ "--dot": PALETTES[id].accent, "--dot-deep": PALETTES[id].deep }}
          aria-pressed={palette === id}
          aria-label={PALETTES[id].label + " theme"}
          title={PALETTES[id].label}
          onClick={pick(id)}
        />
      ))}
      <button type="button" className="void-chip" aria-pressed={motion} onClick={toggleMotion}>
        Motion {motion ? "on" : "off"}
      </button>
      {showFocus && (
        <button type="button" className="void-chip" onClick={() => setFocus(true)}>
          Observe the void
        </button>
      )}
    </div>
  );
}
