// ── Splash: a star brightens, a meteorite streaks close past it, the star flares, then the view opens ──
import React, { useEffect, useState } from "react";
import { useEffectsSettings } from "./EffectsContext.jsx";
import "./splash.css";

const TOTAL_MS = 3300;
const SKIP_MS = 480;

// ── Scene layout: star at the centre, meteor's closest approach just above-right of it ──
const STAR = { x: 400, y: 250 };
const APPROACH = { x: 432, y: 204 };
const HEADING = 157.2;
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + 0.4;
  const d = 22 + (i % 3) * 16;
  return {
    "--sx": (Math.cos(a) * d).toFixed(1) + "px",
    "--sy": (Math.sin(a) * d).toFixed(1) + "px",
    "--delay": (1.36 + (i % 4) * 0.04).toFixed(2) + "s",
  };
});
const FIELD = [
  [90, 70, 1.2],
  [210, 400, 0.9],
  [330, 110, 1],
  [520, 60, 1.3],
  [640, 380, 1],
  [730, 170, 0.8],
  [150, 250, 0.8],
  [610, 290, 1.1],
  [470, 430, 0.9],
  [260, 180, 0.7],
  [700, 450, 0.9],
  [40, 440, 1],
];
const WORD = "UMBRA".split("");

const wanted = (motion) => {
  const query = new URLSearchParams(window.location.search);
  if (query.has("splash")) return true;
  return motion && !sessionStorage.umbraSplash && !query.has("nosplash");
};

export function SplashScreen() {
  const { motion } = useEffectsSettings();
  const [phase, setPhase] = useState(() => (wanted(motion) ? "play" : "done"));

  // ── Timeline and skip: any key or click opens the view early ──
  useEffect(() => {
    if (phase === "done") return undefined;
    sessionStorage.umbraSplash = "shown";
    let timer = setTimeout(() => setPhase("done"), TOTAL_MS);
    const remove = () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
    function skip() {
      remove();
      clearTimeout(timer);
      setPhase("skip");
      timer = setTimeout(() => setPhase("done"), SKIP_MS);
    }
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    return () => {
      clearTimeout(timer);
      remove();
    };
  }, []);

  if (phase === "done") return null;
  return (
    <div className={"splash" + (phase === "skip" ? " is-skipping" : "")} aria-hidden="true">
      <div className="splash__sky" />
      <svg className="splash__scene" viewBox="0 0 800 500">
        <defs>
          <radialGradient id="splashGlow">
            <stop offset="0" style={{ stopColor: "#ffffff", stopOpacity: 1 }} />
            <stop offset="0.22" style={{ stopColor: "var(--accent)", stopOpacity: 0.75 }} />
            <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id="splashTrail" gradientUnits="userSpaceOnUse" x1="-300" y1="0" x2="0" y2="0">
            <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
            <stop offset="0.55" style={{ stopColor: "#ff8a3d", stopOpacity: 0.45 }} />
            <stop offset="0.9" style={{ stopColor: "#ffd29a", stopOpacity: 0.95 }} />
            <stop offset="1" style={{ stopColor: "#fff8ea", stopOpacity: 1 }} />
          </linearGradient>
          <radialGradient id="splashHeat">
            <stop offset="0" style={{ stopColor: "#fff3d6", stopOpacity: 0.95 }} />
            <stop offset="0.45" style={{ stopColor: "#ff8a3d", stopOpacity: 0.55 }} />
            <stop offset="1" style={{ stopColor: "#ff5a2a", stopOpacity: 0 }} />
          </radialGradient>
        </defs>

        {FIELD.map(([x, y, r], i) => (
          <circle key={i} className="splash__dot" cx={x} cy={y} r={r} style={{ "--i": i }} />
        ))}

        <g className="splash__star">
          <circle className="splash__halo" cx={STAR.x} cy={STAR.y} r="48" />
          <path
            className="splash__spikes"
            d="M400 192 L403 247 L458 250 L403 253 L400 308 L397 253 L342 250 L397 247 Z"
          />
          <path
            className="splash__spikes splash__spikes--x"
            d="M400 192 L403 247 L458 250 L403 253 L400 308 L397 253 L342 250 L397 247 Z"
          />
          <circle className="splash__core" cx={STAR.x} cy={STAR.y} r="5" />
        </g>
        <circle className="splash__flare" cx={STAR.x} cy={STAR.y} r="30" />

        <g transform={`translate(${APPROACH.x} ${APPROACH.y})`}>
          <g className="splash__debris">
            {SPARKS.map((s, i) => (
              <circle key={i} className="splash__spark" r="1.8" style={s} />
            ))}
          </g>
          <g className="splash__meteor">
            <g transform={`rotate(${HEADING})`}>
              <path className="splash__trail" d="M0 -9 Q -120 -3 -300 0 Q -120 3 0 9 Z" />
              <path className="splash__trail splash__trail--core" d="M0 -3 Q -80 -1 -170 0 Q -80 1 0 3 Z" />
              <circle className="splash__heat" r="18" />
              <path className="splash__rock" d="M-8 -6 L-1 -10 L8 -6 L10 2 L4 9 L-5 8 L-10 1 Z" />
            </g>
          </g>
        </g>
      </svg>
      <div className="splash__word">
        <span className="splash__letters">
          {WORD.map((ch, i) => (
            <span key={i} style={{ "--i": i }}>
              {ch}
            </span>
          ))}
        </span>
        <span className="splash__tag">The night a star disappeared</span>
      </div>
      <span className="splash__skip">Press any key to skip</span>
    </div>
  );
}
