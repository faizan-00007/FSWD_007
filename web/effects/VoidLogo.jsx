// ── Brand mark: a vibrating black hole with a spinning disk and an orbiting companion ──
import React, { useEffect, useRef, useState } from "react";

export function VoidLogo({ size = 38 }) {
  const [charged, setCharged] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const fire = () => {
    setCharged(true);
    window.dispatchEvent(new CustomEvent("umbra:pulse"));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCharged(false), 900);
  };

  return (
    <button
      type="button"
      className={"void-logo" + (charged ? " is-charged" : "")}
      style={{ "--logo-size": size + "px" }}
      onClick={fire}
      aria-label="Umbra logo, send a gravitational pulse"
    >
      <span className="void-logo__corona" />
      <span className="void-logo__disk" />
      <span className="void-logo__horizon" />
      <span className="void-logo__disk void-logo__disk--front" />
      <span className="void-logo__orbit">
        <span className="void-logo__companion" />
      </span>
      <span className="void-logo__wave" />
    </button>
  );
}
