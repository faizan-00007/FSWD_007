// ── Splash: five light strokes fly in and lock into a star, a shadow eclipses it, then the view opens ──
import React, { useEffect, useState } from "react";
import { useEffectsSettings } from "./EffectsContext.jsx";
import "./splash.css";

const C = 200;
const R = 118;
const RI = 45;
const TOTAL_MS = 3150;
const SKIP_MS = 480;

// ── Star geometry: tips of a pentagram, its outline and the five fly-in strokes ──
const at = (k, rad) => {
  const a = ((-90 + k * 72) * Math.PI) / 180;
  return [C + Math.cos(a) * rad, C + Math.sin(a) * rad];
};
const TIPS = [0, 1, 2, 3, 4].map((k) => at(k, R));
const STAR = Array.from({ length: 10 }, (_, i) =>
  at(i / 2, i % 2 ? RI : R)
    .map((n) => n.toFixed(2))
    .join(","),
).join(" ");
const STROKES = TIPS.map((p, k) => {
  const q = TIPS[(k + 2) % 5];
  const mx = (p[0] + q[0]) / 2 - C;
  const my = (p[1] + q[1]) / 2 - C;
  const d = Math.hypot(mx, my) || 1;
  return {
    x1: p[0],
    y1: p[1],
    x2: q[0],
    y2: q[1],
    style: {
      "--len": Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(1),
      "--dx": ((mx / d) * 280).toFixed(1) + "px",
      "--dy": ((my / d) * 280).toFixed(1) + "px",
      "--rot": (k % 2 ? 40 : -40) + "deg",
      "--delay": (0.1 + k * 0.13).toFixed(2) + "s",
    },
  };
});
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
      <svg className="splash__mark" viewBox="0 0 400 400">
        <defs>
          <radialGradient id="splashCore" cx="50%" cy="46%" r="62%">
            <stop offset="0" style={{ stopColor: "#ffffff" }} />
            <stop offset="0.35" style={{ stopColor: "var(--accent-2)" }} />
            <stop offset="1" style={{ stopColor: "var(--accent)" }} />
          </radialGradient>
        </defs>
        <circle className="splash__ring" cx={C} cy={C} r="160" />
        <circle className="splash__ring splash__ring--dash" cx={C} cy={C} r="178" />
        <polygon className="splash__core" points={STAR} />
        {STROKES.map((s, i) => (
          <line key={"glow" + i} className="splash__stroke" {...s} />
        ))}
        {STROKES.map((s, i) => (
          <line key={"core" + i} className="splash__stroke splash__stroke--core" {...s} />
        ))}
        {TIPS.map(([x, y], i) => (
          <circle
            key={i}
            className="splash__spark"
            cx={x}
            cy={y}
            r="5"
            style={{ "--delay": (0.95 + i * 0.07).toFixed(2) + "s" }}
          />
        ))}
        <g className="splash__eclipse">
          <circle className="splash__shadow" cx={C} cy={C} r="40" />
        </g>
        <circle className="splash__flare" cx={C} cy={C} r="48" />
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
