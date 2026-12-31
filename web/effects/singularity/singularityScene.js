// ── Umbra Singularity: a lensed binary black hole drawn on a 2D canvas ──
// Built from the Vacuum-in-the-Void scenes (lensed disk, Doppler beaming, orbiting micro hole)
// and extended with a textured spinning disk, an asymmetric double photon ring, polar jets,
// gravitational-wave ripples, a tidal bridge to the companion, a lensed "Umbra-1" target star
// that splits into two images as it passes behind the hole, and sakura petals that are
// captured, spiralled and stretched by the hole.
import { PALETTES, DEFAULT_PALETTE } from "./palettes.js";

const TAU = Math.PI * 2;
const TILT = 0.3;
const ROT = -0.16;
const DISK_IN = 1.5;
const DISK_OUT = 4.1;
const LENS_OUT = 2.6;
const COMPANION_ORBIT = 2.75;
const COMPANION_SIZE = 0.24;
const COMPANION_SPEED = 0.5;
const EINSTEIN = 1.35;
const RIPPLE_EVERY = 3.2;

const hexRgb = (v) => {
  const n = parseInt(String(v).slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c.getContext("2d") ? c : null;
}

const CENTRED = () => ({ x: 0.5, y: 0.5 });

export function createSingularityScene(options = {}) {
  const opt = {
    anchor: CENTRED,
    coreRatio: () => 0.11,
    pointerMode: "lean",
    petals: "auto",
    density: 1,
    ...options,
  };
  const rand = Math.random;

  // ── Scene state ──
  let w = 0;
  let h = 0;
  let unit = 0;
  let core = 0;
  let bx = 0;
  let by = 0;
  let ax = 0;
  let ay = 0;
  let cx = 0;
  let cy = 0;
  let t = 0;
  let paletteId = DEFAULT_PALETTE;
  let C = {};
  let stars = [];
  let matter = [];
  let petals = [];
  let ripples = [];
  let flashes = [];
  let trail = [];
  let knots = [];
  let farLayer = null;
  let texture = null;
  let diskFrame = null;
  let lensSprite = null;
  let bloomSprite = null;
  let leanX = 0;
  let leanY = 0;
  let parX = 0;
  let parY = 0;
  let glow = 0;
  let flare = 0;
  let pulse = null;
  let compA = 0.6;
  let rippleClock = 0;
  let petalClock = 0;
  let knotClock = 0;
  let target = null;
  let eclipse = 0;
  const readout = { magnification: 1, companionPeriod: TAU / COMPANION_SPEED, occulted: false };

  const petalsOn = () => opt.petals === true || (opt.petals === "auto" && paletteId === "sakura");
  const small = () => w < 700;

  // ── Palette and cached sprites ──
  function applyPalette(id) {
    paletteId = PALETTES[id] ? id : DEFAULT_PALETTE;
    const p = PALETTES[paletteId];
    C = {
      hot: hexRgb(p.hot),
      mid: hexRgb(p.mid),
      deep: hexRgb(p.deep),
      star: hexRgb(p.star),
      jet: hexRgb(p.jet),
      petal: hexRgb(p.petal),
      petalEdge: hexRgb(p.petalEdge),
    };
  }

  function buildFar() {
    const c = makeCanvas(w + 40, h + 40);
    if (!c) return null;
    const g = c.getContext("2d");
    const r = mulberry32(241941);
    for (let i = 0; i < 4; i++) {
      const x = r() * c.width;
      const y = r() * c.height;
      const rad = unit * (0.25 + r() * 0.35);
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, rgba(i % 2 ? C.deep : C.mid, 0.07));
      grad.addColorStop(1, rgba(C.deep, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, c.width, c.height);
    }
    const n = Math.min(320, Math.round((w * h) / 7000));
    g.fillStyle = rgba(C.star, 1);
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.15 + r() * 0.45;
      g.fillRect(r() * c.width, r() * c.height, 1, 1);
    }
    return c;
  }

  function buildTexture() {
    const R = Math.max(8, core * DISK_OUT);
    const c = makeCanvas(R * 2, R * 2);
    if (!c) return null;
    const g = c.getContext("2d");
    g.translate(R, R);
    const inner = (core * DISK_IN) / R;
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, R);
    grad.addColorStop(0, rgba(C.hot, 0));
    grad.addColorStop(Math.max(0, inner - 0.01), rgba(C.hot, 0));
    grad.addColorStop(inner, rgba(C.hot, 1));
    grad.addColorStop(inner + 0.1, rgba(C.mid, 0.95));
    grad.addColorStop(inner + 0.38, rgba(C.deep, 0.55));
    grad.addColorStop(1, rgba(C.deep, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.fill();
    // Turbulent filaments so the spinning disk visibly rotates.
    const r = mulberry32(90210);
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (let i = 0; i < 110; i++) {
      const rad = core * (DISK_IN + 0.05 + Math.pow(r(), 1.3) * (DISK_OUT - DISK_IN - 0.4));
      const a0 = r() * TAU;
      const span = 0.2 + r() * 1.1;
      const closeness = 1 - (rad - core * DISK_IN) / (core * (DISK_OUT - DISK_IN));
      g.strokeStyle = rgba(r() > 0.5 ? C.hot : C.mid, 0.05 + 0.22 * closeness * r());
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      g.arc(0, 0, rad, a0, a0 + span);
      g.stroke();
    }
    return c;
  }

  function buildLens() {
    const L = Math.max(8, core * LENS_OUT);
    const c = makeCanvas(L * 2, L * 2);
    if (!c) return null;
    const g = c.getContext("2d");
    g.translate(L, L);
    const inner = (core * 1.02) / L;
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, L);
    grad.addColorStop(0, rgba(C.hot, 0));
    grad.addColorStop(inner, rgba(C.hot, 0));
    grad.addColorStop(inner + 0.02, rgba(C.hot, 1));
    grad.addColorStop(inner + 0.16, rgba(C.mid, 0.8));
    grad.addColorStop(inner + 0.42, rgba(C.deep, 0.32));
    grad.addColorStop(1, rgba(C.deep, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, L, 0, TAU);
    g.fill();
    g.globalCompositeOperation = "destination-in";
    const mask = g.createLinearGradient(0, -L, 0, L);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(0.38, "rgba(0,0,0,0.75)");
    mask.addColorStop(0.5, "rgba(0,0,0,0.1)");
    mask.addColorStop(0.62, "rgba(0,0,0,0.3)");
    mask.addColorStop(1, "rgba(0,0,0,0.5)");
    g.fillStyle = mask;
    g.fillRect(-L, -L, L * 2, L * 2);
    g.globalCompositeOperation = "source-atop";
    const beam = g.createLinearGradient(-L, 0, L, 0);
    beam.addColorStop(0, "rgba(255,250,240,0.45)");
    beam.addColorStop(0.45, "rgba(255,255,255,0)");
    beam.addColorStop(1, "rgba(20,0,8,0.6)");
    g.fillStyle = beam;
    g.fillRect(-L, -L, L * 2, L * 2);
    return c;
  }

  function buildBloom() {
    const B = Math.max(8, core * 7);
    const c = makeCanvas(B * 2, B * 2);
    if (!c) return null;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(B, B, core * 0.9, B, B, B);
    grad.addColorStop(0, rgba(C.mid, 0.42));
    grad.addColorStop(0.25, rgba(C.mid, 0.14));
    grad.addColorStop(0.6, rgba(C.deep, 0.05));
    grad.addColorStop(1, rgba(C.deep, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, B * 2, B * 2);
    return c;
  }

  function buildSprites() {
    farLayer = buildFar();
    texture = buildTexture();
    lensSprite = buildLens();
    bloomSprite = buildBloom();
    const R = Math.max(8, core * DISK_OUT);
    diskFrame = makeCanvas(R * 2, R * 2 * TILT + 4);
  }

  // ── Particles: stars, disk matter, petals ──
  const makeStar = (r, a) => ({
    r,
    a,
    size: 0.6 + rand() * 1.5,
    alpha: 0.35 + rand() * 0.65,
    z: 0.5 + rand(),
    tw: rand() * TAU,
    dx: 0,
    dy: 0,
  });
  const respawnR = () => core * 1.9;
  const randomStar = () => {
    const rMax = Math.hypot(w, h) * 0.62;
    return makeStar(respawnR() + rand() * Math.max(1, rMax - respawnR()), rand() * TAU);
  };
  const edgeStar = () => {
    const side = Math.floor(rand() * 4);
    const x = side === 0 ? 0 : side === 1 ? w : rand() * w;
    const y = side === 2 ? 0 : side === 3 ? h : rand() * h;
    return makeStar(Math.max(core * 2, Math.hypot(x - bx, y - by)), Math.atan2(y - by, x - bx));
  };
  const makeMatter = (infall = false) => {
    const k = Math.pow(rand(), 0.8);
    return {
      a: rand() * TAU,
      r: infall
        ? core * (DISK_OUT - 0.2 - rand() * 0.6)
        : core * (DISK_IN + 0.1 + k * (DISK_OUT - DISK_IN - 0.3)),
      hot: rand(),
      vr: infall ? -core * (0.35 + rand() * 0.35) : 0,
    };
  };
  const omegaOf = (r) => 1.6 * Math.pow(core / r, 1.5);

  function makePetal() {
    const scale = clamp(unit / 700, 0.6, 1.3);
    const fromLeft = rand() < 0.35;
    return {
      x: fromLeft ? -20 : rand() * w * 0.85,
      y: fromLeft ? rand() * h * 0.6 : -20,
      vx: 14 + rand() * 26,
      vy: 18 + rand() * 24,
      rot: rand() * TAU,
      vrot: (rand() - 0.5) * 2.4,
      size: (5 + rand() * 4.5) * scale,
      seed: rand() * TAU,
      stretch: 1,
      alpha: 0.75 + rand() * 0.25,
    };
  }

  const newTarget = () => ({
    s: -unit * 0.75,
    b: (rand() * 2 - 1) * core * 1.1,
    speed: unit * (0.03 + rand() * 0.015),
  });

  function budget() {
    const base = clamp(Math.round(((w * h) / 5000) * opt.density), 50, 340);
    const stars = Math.round(base * (small() ? 0.6 : 1));
    return {
      stars,
      matter: clamp(Math.round(stars * 0.65), 50, 230),
      petals: small() ? 10 : 22,
    };
  }

  // ── Geometry helpers ──
  function toScreen(lx, ly) {
    const c = Math.cos(ROT);
    const s = Math.sin(ROT);
    return [cx + lx * c - ly * s, cy + lx * s + ly * c];
  }
  function companion() {
    const r = core * COMPANION_ORBIT;
    const lx = Math.cos(compA) * r;
    const ly = Math.sin(compA) * r * TILT;
    const [x, y] = toScreen(lx, ly);
    return { x, y, lx, ly, front: Math.sin(compA) > 0, size: core * COMPANION_SIZE };
  }

  function layout(keepCentre) {
    unit = Math.min(w, h);
    core = unit * opt.coreRatio(w, h);
    const a = opt.anchor(w, h);
    ax = w * a.x;
    ay = h * a.y;
    if (!keepCentre) {
      bx = ax;
      by = ay;
    }
    cx = bx;
    cy = by;
  }

  // ── Simulation step ──
  function step(dtMs, pointer) {
    const dt = Math.min(0.05, dtMs / 1000);
    t += dt;
    bx += (ax - bx) * Math.min(1, dt * 1.6);
    by += (ay - by) * Math.min(1, dt * 1.6);

    const tx = pointer ? ((pointer.x - bx) / Math.max(1, w)) * 2 : Math.sin(t * 0.13) * 0.6;
    const ty = pointer ? ((pointer.y - by) / Math.max(1, h)) * 2 : Math.cos(t * 0.1) * 0.4;
    parX += (tx - parX) * Math.min(1, dt * 2);
    parY += (ty - parY) * Math.min(1, dt * 2);

    const k = Math.min(1, dt * 3);
    const maxLean = core * 0.3;
    const wantX = pointer ? clamp((pointer.x - bx) / (w / 2), -1, 1) * maxLean : 0;
    const wantY = pointer ? clamp((pointer.y - by) / (h / 2), -1, 1) * maxLean : 0;
    leanX += (wantX - leanX) * k;
    leanY += (wantY - leanY) * k;
    const near = pointer ? Math.max(0, 1 - Math.hypot(pointer.x - bx, pointer.y - by) / (unit * 0.6)) : 0;
    glow += (near - glow) * k;
    flare = Math.max(0, flare - dt * 0.8);

    // Binary orbit: the main hole wobbles around the barycentre opposite the companion.
    compA -= COMPANION_SPEED * dt;
    const comp0 = companion();
    cx = bx + leanX - comp0.lx * 0.05;
    cy = by + leanY - comp0.ly * 0.05;
    const comp = companion();
    trail.push({ x: comp.x, y: comp.y, front: comp.front });
    if (trail.length > 26) trail.shift();
    const projected = Math.hypot(comp.x - cx, comp.y - cy);
    const behind = !comp.front && projected < core * 1.5 ? 1 - projected / (core * 1.5) : 0;
    eclipse += (behind - eclipse) * Math.min(1, dt * 6);

    // Gravitational-wave ripples from the binary.
    rippleClock += dt;
    if (rippleClock > RIPPLE_EVERY) {
      rippleClock = 0;
      ripples.push({ r: core * 1.2, life: 1 });
    }
    for (const rp of ripples) {
      rp.r += unit * 0.28 * dt;
      rp.life -= dt / 4.5;
    }
    ripples = ripples.filter((rp) => rp.life > 0);

    // Jet knots travelling outwards along the spin axis.
    knotClock += dt;
    if (knotClock > 0.45) {
      knotClock = 0;
      knots.push({ s: 0, side: rand() < 0.5 ? -1 : 1, jitter: (rand() - 0.5) * 0.4 });
    }
    for (const kn of knots) kn.s += dt * 0.32;
    knots = knots.filter((kn) => kn.s < 1);

    // Disk matter: Keplerian orbits, fed matter spirals in and flashes at the horizon.
    for (const m of matter) {
      m.a -= omegaOf(m.r) * dt;
      if (m.vr) {
        m.r += m.vr * dt * (1 + (core * 2) / m.r);
        if (m.r < core * 1.15) {
          const [fx, fy] = toScreen(Math.cos(m.a) * m.r, Math.sin(m.a) * m.r * TILT);
          flashes.push({ x: fx, y: fy, age: 0, life: 0.5, size: core * 0.18, color: C.hot });
          Object.assign(m, makeMatter(false));
        }
      }
    }

    // Stars: slow inspiral, lensing is applied when drawing.
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const rn = Math.max(0.05, s.r / unit);
      s.a += (0.035 / Math.pow(rn, 1.5)) * dt;
      s.r -= (0.005 / Math.sqrt(rn)) * unit * dt * (1 + 2 / (1 + rn * 4));
      s.dx *= 0.94;
      s.dy *= 0.94;
      if (pointer && opt.pointerMode === "deflect") {
        const x = bx + Math.cos(s.a) * s.r + s.dx;
        const y = by + Math.sin(s.a) * s.r + s.dy;
        const ox = x - pointer.x;
        const oy = y - pointer.y;
        const d = Math.hypot(ox, oy);
        if (d > 0 && d < 150) {
          const f = (1 - d / 150) * 3;
          s.dx += (ox / d) * f;
          s.dy += (oy / d) * f;
        }
      }
      if (pulse) {
        const x = bx + Math.cos(s.a) * s.r + s.dx;
        const y = by + Math.sin(s.a) * s.r + s.dy;
        const ox = pulse.x - x;
        const oy = pulse.y - y;
        const d = Math.hypot(ox, oy);
        const reach = unit * 0.55;
        if (d > 1 && d < reach) {
          const f = (1 - d / reach) * (pulse.age < 0.35 ? 4 : -2.5);
          s.dx += (ox / d) * f;
          s.dy += (oy / d) * f;
        }
      }
      if (s.r < respawnR()) stars[i] = edgeStar();
    }
    if (pulse) {
      pulse.age += dt;
      if (pulse.age > 0.9) pulse = null;
    }

    // Umbra-1: a background star that drifts behind the hole and is lensed into two images.
    if (!target) target = newTarget();
    target.s += target.speed * dt;
    if (target.s > unit * 0.75) target = newTarget();

    // Sakura petals: drift on the wind until the hole captures and stretches them.
    if (petalsOn()) {
      petalClock += dt;
      const cap = budget().petals;
      if (petalClock > 0.6 && petals.length < cap) {
        petalClock = 0;
        petals.push(makePetal());
      }
      const capture = core * 6;
      for (const p of petals) {
        p.vx += Math.sin(t * 0.7 + p.seed) * 6 * dt;
        const ox = cx - p.x;
        const oy = cy - p.y;
        const d = Math.max(1, Math.hypot(ox, oy));
        if (d < capture) {
          const pull = 34 * Math.pow(capture / d, 2);
          p.vx += ((ox / d) * pull - (oy / d) * pull * 0.75) * dt;
          p.vy += ((oy / d) * pull + (ox / d) * pull * 0.75) * dt;
          p.vx *= 0.992;
          p.vy *= 0.992;
        }
        p.stretch = 1 + clamp((capture - d) / capture, 0, 1) * 2.6;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.dist = d;
        if (d < core * 1.05) {
          p.dead = true;
          flashes.push({ x: p.x, y: p.y, age: 0, life: 0.6, size: core * 0.22, color: C.petal });
        }
        if (p.x > w + 40 || p.y > h + 40) p.dead = true;
      }
      petals = petals.filter((p) => !p.dead);
    } else if (petals.length) {
      petals = [];
    }

    for (const f of flashes) f.age += dt;
    flashes = flashes.filter((f) => f.age < f.life);
  }

  // ── Drawing ──
  function renderDisk() {
    if (!diskFrame || !texture) return;
    const g = diskFrame.getContext("2d");
    const W = diskFrame.width;
    const H = diskFrame.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, W, H);
    g.translate(W / 2, H / 2);
    g.scale(1, TILT);
    g.rotate(-t * 0.22);
    g.drawImage(texture, -texture.width / 2, -texture.height / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-atop";
    const grad = g.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, "rgba(255,250,240,0.5)");
    grad.addColorStop(0.42, "rgba(255,255,255,0)");
    grad.addColorStop(0.58, "rgba(30,0,10,0.08)");
    grad.addColorStop(1, "rgba(20,0,8,0.7)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
  }

  function drawStars(ctx) {
    const comp = companion();
    const lensR = core * 1.7;
    const warpR = core * 6;
    const compLens = core * 0.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = rgba(C.star, 1);
    ctx.strokeStyle = rgba(C.star, 1);
    for (const s of stars) {
      const bend = (lensR * lensR) / s.r;
      let rApp = s.r + bend;
      for (const rp of ripples) {
        const dd = s.r - rp.r;
        const band = core * 0.9;
        if (Math.abs(dd) < band) rApp += Math.sin((dd / band) * Math.PI) * core * 0.08 * rp.life;
      }
      const ox = parX * (s.z - 1) * 14;
      const oy = parY * (s.z - 1) * 14;
      let x = cx + Math.cos(s.a) * rApp + s.dx + ox;
      let y = cy + Math.sin(s.a) * rApp + s.dy + oy;
      const qx = x - comp.x;
      const qy = y - comp.y;
      const qd = Math.hypot(qx, qy);
      if (qd > 0.5 && qd < core * 2.2) {
        const push = (compLens * compLens) / qd;
        x += (qx / qd) * push;
        y += (qy / qd) * push;
      }
      const twinkle = 0.75 + 0.25 * Math.sin(t * 2 + s.tw);
      if (s.r < warpR) {
        const dim = clamp((s.r - respawnR()) / Math.max(1, warpR - respawnR()), 0.15, 1);
        ctx.globalAlpha = s.alpha * (0.25 + 0.75 * dim);
        const len = Math.min(0.7, (unit * 0.06) / s.r + Math.min(1, bend / core) * 0.15);
        ctx.lineWidth = s.size * 0.8;
        ctx.beginPath();
        ctx.arc(cx + s.dx, cy + s.dy, rApp, s.a - len, s.a);
        ctx.stroke();
      } else {
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillRect(x, y, s.size, s.size);
      }
    }
    ctx.restore();
  }

  function drawRipples(ctx) {
    ctx.save();
    ctx.lineWidth = 1.2;
    for (const rp of ripples) {
      ctx.strokeStyle = rgba(C.mid, 0.13 * rp.life);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rp.r, rp.r * 0.82, ROT, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTarget(ctx) {
    if (!target) return;
    const theta = core * EINSTEIN;
    const bm = Math.max(0.5, Math.hypot(target.s, target.b));
    const u = bm / theta;
    const root = Math.sqrt(bm * bm + 4 * theta * theta);
    const A = (u * u + 2) / (u * Math.sqrt(u * u + 4));
    const phi = Math.atan2(target.b, target.s);
    const images = [
      { r: (bm + root) / 2, ang: phi, mag: (A + 1) / 2 },
      { r: (root - bm) / 2, ang: phi + Math.PI, mag: (A - 1) / 2 },
    ];
    const size = core * 0.06;
    let visible = 0;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const im of images) {
      if (im.r < core * 1.04 || im.mag < 0.02) continue;
      visible++;
      const span = clamp((size * 2.4) / bm, 0.02, 1.7) * Math.min(1, 0.4 + im.mag * 0.3);
      const alpha = clamp(0.35 + 0.3 * im.mag, 0, 1);
      ctx.strokeStyle = rgba(C.hot, alpha);
      ctx.shadowColor = rgba(C.mid, 1);
      ctx.shadowBlur = 8 + im.mag * 4;
      ctx.lineWidth = clamp(1.2 + Math.sqrt(im.mag), 1.2, 3.6);
      ctx.beginPath();
      ctx.arc(cx, cy, im.r, im.ang - span / 2, im.ang + span / 2);
      ctx.stroke();
      if (im === images[0] && u > 2.5) {
        const x = cx + Math.cos(im.ang) * im.r;
        const y = cy + Math.sin(im.ang) * im.r;
        const spike = size * 2.2;
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(C.hot, 0.55);
        ctx.beginPath();
        ctx.moveTo(x - spike, y);
        ctx.lineTo(x + spike, y);
        ctx.moveTo(x, y - spike);
        ctx.lineTo(x, y + spike);
        ctx.stroke();
      }
    }
    ctx.restore();
    readout.magnification = A;
    readout.occulted = visible < 2;
  }

  function drawJets(ctx) {
    const L = core * 6.5;
    const flicker = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 3.7);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const side of [-1, 1]) {
      const grad = ctx.createLinearGradient(0, 0, 0, side * L);
      grad.addColorStop(0, rgba(C.jet, (side < 0 ? 0.32 : 0.18) * flicker));
      grad.addColorStop(1, rgba(C.jet, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-core * 0.1, 0);
      ctx.lineTo(-core * 0.55, side * L);
      ctx.lineTo(core * 0.55, side * L);
      ctx.lineTo(core * 0.1, 0);
      ctx.closePath();
      ctx.fill();
    }
    for (const kn of knots) {
      const y = kn.side * (core * 1.1 + kn.s * L * 0.9);
      ctx.globalAlpha = (1 - kn.s) * (kn.side < 0 ? 0.8 : 0.45);
      ctx.fillStyle = rgba(C.hot, 1);
      ctx.beginPath();
      ctx.arc(kn.jitter * core * kn.s, y, Math.max(1, core * 0.035 * (1 - kn.s * 0.5)), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMatter(ctx, front) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, unit * 0.003);
    for (const m of matter) {
      if (Math.sin(m.a) > 0 !== front) continue;
      const trailA = omegaOf(m.r) * 0.18;
      const x1 = Math.cos(m.a) * m.r;
      const y1 = Math.sin(m.a) * m.r * TILT;
      const x0 = Math.cos(m.a + trailA) * m.r;
      const y0 = Math.sin(m.a + trailA) * m.r * TILT;
      const beam = 0.5 - 0.5 * Math.cos(m.a);
      ctx.globalAlpha = Math.min(1, (0.25 + 0.75 * beam) * (0.45 + 0.55 * m.hot) * (1 + flare * 0.6));
      ctx.strokeStyle = rgba(beam > 0.5 ? C.hot : C.mid, 1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCompanion(ctx, comp) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      if (p.front !== comp.front) continue;
      ctx.globalAlpha = (i / trail.length) * 0.3;
      ctx.fillStyle = rgba(C.mid, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, comp.size * (0.6 + (i / trail.length) * 0.5), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const halo = ctx.createRadialGradient(comp.x, comp.y, comp.size * 0.8, comp.x, comp.y, comp.size * 2.6);
    halo.addColorStop(0, rgba(C.hot, 0.9));
    halo.addColorStop(0.3, rgba(C.mid, 0.7));
    halo.addColorStop(1, rgba(C.deep, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(comp.x, comp.y, comp.size * 2.6, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(comp.x, comp.y);
    ctx.rotate(ROT);
    ctx.strokeStyle = rgba(C.mid, 0.85);
    ctx.lineWidth = Math.max(1, comp.size * 0.22);
    ctx.beginPath();
    ctx.ellipse(0, 0, comp.size * 2, comp.size * 2 * TILT * 1.4, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(comp.x, comp.y, comp.size, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = rgba(C.hot, 0.95);
    ctx.stroke();
  }

  function drawBridge(ctx, comp) {
    const angle = Math.atan2(comp.y - cy, comp.x - cx);
    const r0 = core * DISK_OUT * 0.75;
    const sx = cx + Math.cos(angle) * r0;
    const sy = cy + Math.sin(angle) * r0 * 0.45;
    const mx = (sx + comp.x) / 2 + Math.sin(t) * core * 0.2;
    const my = (sy + comp.y) / 2 - core * 0.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(C.mid, 0.22);
    ctx.lineWidth = Math.max(1, core * 0.05);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, comp.x, comp.y);
    ctx.stroke();
    ctx.fillStyle = rgba(C.hot, 0.8);
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.6 + i / 5) % 1;
      const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * comp.x;
      const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * comp.y;
      ctx.globalAlpha = 0.3 + 0.5 * u;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, core * 0.03), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPhotonRing(ctx) {
    const breath = 0.8 + 0.2 * Math.sin((TAU * t) / 3);
    const grad = ctx.createLinearGradient(-core, 0, core, 0);
    grad.addColorStop(0, rgba(C.hot, 1));
    grad.addColorStop(0.5, rgba(C.mid, 0.85));
    grad.addColorStop(1, rgba(C.deep, 0.6));
    ctx.save();
    ctx.globalAlpha = Math.min(1, breath + glow * 0.4 + flare * 0.5);
    ctx.shadowColor = rgba(C.mid, 1);
    ctx.shadowBlur = Math.max(4, unit * 0.025) * (1 + flare);
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1, unit * 0.0035);
    ctx.beginPath();
    ctx.arc(0, 0, core * 1.035, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.35 * breath;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, core * 1.075, 0, TAU);
    ctx.stroke();
    if (eclipse > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = eclipse * 0.8;
      ctx.strokeStyle = rgba(C.hot, 1);
      ctx.shadowColor = rgba(C.mid, 1);
      ctx.shadowBlur = 18;
      ctx.lineWidth = Math.max(1.5, core * 0.04);
      ctx.beginPath();
      ctx.arc(0, 0, core * 1.28, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPetals(ctx) {
    ctx.save();
    for (const p of petals) {
      const fade = p.dist !== undefined ? clamp((p.dist - core * 1.05) / (core * 1.6), 0, 1) : 1;
      if (fade <= 0) continue;
      const s = p.size / Math.sqrt(p.stretch);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.stretch > 1.15 ? Math.atan2(p.vy, p.vx) : p.rot);
      ctx.scale(p.stretch, 1 / Math.sqrt(p.stretch));
      ctx.globalAlpha = p.alpha * fade;
      const grad = ctx.createLinearGradient(-s, 0, s, 0);
      grad.addColorStop(0, rgba(C.petalEdge, 1));
      grad.addColorStop(1, rgba(C.petal, 1));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.9, s * 0.8, -s * 0.38);
      ctx.lineTo(s * 0.55, 0);
      ctx.lineTo(s * 0.8, s * 0.38);
      ctx.quadraticCurveTo(-s * 0.2, s * 0.9, -s, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEffects(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const f of flashes) {
      const p = f.age / f.life;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size * (1 + p));
      g.addColorStop(0, rgba(f.color, 0.9 * (1 - p)));
      g.addColorStop(1, rgba(f.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * (1 + p), 0, TAU);
      ctx.fill();
    }
    if (pulse) {
      const p = pulse.age / 0.9;
      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.strokeStyle = rgba(C.hot, 1);
      ctx.lineWidth = Math.max(1, unit * 0.004) * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, unit * 0.04 + unit * 0.5 * p, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(ctx) {
    ctx.clearRect(0, 0, w, h);
    if (farLayer) ctx.drawImage(farLayer, -20 - parX * 6, -20 - parY * 6);
    drawRipples(ctx);
    drawStars(ctx);
    drawTarget(ctx);
    renderDisk();
    const comp = companion();
    if (!comp.front && eclipse < 0.6) drawCompanion(ctx, comp);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ROT);
    if (bloomSprite) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(bloomSprite, -bloomSprite.width / 2, -bloomSprite.height / 2);
      const extra = glow * 0.9 + flare;
      if (extra > 0.02) {
        ctx.globalAlpha = Math.min(1, extra);
        ctx.drawImage(bloomSprite, -bloomSprite.width / 2, -bloomSprite.height / 2);
      }
      ctx.restore();
    }
    drawJets(ctx);
    if (diskFrame) {
      ctx.drawImage(diskFrame, -diskFrame.width / 2, -diskFrame.height / 2);
      if (flare > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = flare * 0.6;
        ctx.drawImage(diskFrame, -diskFrame.width / 2, -diskFrame.height / 2);
        ctx.restore();
      }
    }
    drawMatter(ctx, false);
    if (lensSprite) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(lensSprite, -lensSprite.width / 2, -lensSprite.height / 2);
      ctx.restore();
    }
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(0, 0, core, 0, TAU);
    ctx.fill();
    if (diskFrame) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, core * 1.02, 0, TAU);
      ctx.clip();
      const W = diskFrame.width;
      const H = diskFrame.height;
      ctx.drawImage(diskFrame, 0, H / 2, W, H / 2, -W / 2, 0, W, H / 2);
      ctx.restore();
    }
    drawMatter(ctx, true);
    drawPhotonRing(ctx);
    ctx.restore();

    if (comp.front) {
      drawBridge(ctx, comp);
      drawCompanion(ctx, comp);
    }
    drawPetals(ctx);
    drawEffects(ctx);
  }

  // ── Public API ──
  return {
    resize(width, height) {
      w = width;
      h = height;
      layout(false);
      buildSprites();
      const b = budget();
      stars = Array.from({ length: b.stars }, randomStar);
      matter = Array.from({ length: b.matter }, () => makeMatter(false));
      petals = [];
      ripples = [];
      target = newTarget();
      target.s = -unit * 0.2;
    },
    setAnchor(fn, snap = false) {
      opt.anchor = fn || CENTRED;
      if (w) layout(!snap);
    },
    setPalette(id) {
      applyPalette(id);
      if (w) buildSprites();
    },
    step,
    draw,
    pulse(x, y) {
      const px = x ?? cx;
      const py = y ?? cy;
      pulse = { x: px, y: py, age: 0 };
      flare = 1;
      ripples.push({ r: core * 1.2, life: 1 });
      for (let i = 0; i < 26; i++) matter[Math.floor(rand() * matter.length)] = makeMatter(true);
    },
    get readout() {
      return readout;
    },
    init(id) {
      applyPalette(id);
    },
  };
}
