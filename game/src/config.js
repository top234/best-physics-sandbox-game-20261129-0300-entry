// WRECKYARD config: tuning, part catalogue and challenge definitions.
// All numbers are world units (pixels at zoom 1). The yard is 1600 wide,
// the ground sits at y = 640, the sky above it.
export const WORLD = {
  width: 1600,
  height: 720,
  groundY: 640,
  gravity: 900,          // px/s^2, normal gravity
  lowGravity: 320,
  windMax: 260,
  substeps: 2,
  constraintIters: 8,
};

export const PART_TYPES = {
  wood:   { name: 'Wood Beam',   key: '1', color: '#b07a3e', dark: '#7d5426', light: '#d9a55f', mass: 1.0, break: 0.16, len: 120, w: 14, desc: 'Light beam, snaps under load' },
  steel:  { name: 'Steel Beam',  key: '2', color: '#7d92a8', dark: '#4d6178', light: '#a9bccd', mass: 2.2, break: 0.45, len: 120, w: 14, desc: 'Heavy beam, very strong' },
  wheel:  { name: 'Motor Wheel', key: '3', color: '#22242a', dark: '#101116', light: '#f2c230', mass: 1.6, break: 0.30, r: 26,  desc: 'Rolls + spins with a motor' },
  balloon:{ name: 'Balloon',     key: '4', color: '#e33f4e', dark: '#a01f2c', light: '#ff8a94', mass: 0.4, break: 0.20, r: 24,  lift: 1250, desc: 'Lifts whatever it holds' },
  rope:   { name: 'Rope',        key: '5', color: '#c9a86a', dark: '#8a6f3a', light: '#e8d199', mass: 0.3, break: 0.22, desc: 'Pulls only, goes slack' },
  spring: { name: 'Spring',      key: '6', color: '#3fa7d6', dark: '#1f6f96', light: '#8fd4f2', mass: 0.5, break: 0.30, desc: 'Pushes and bounces' },
  ball:   { name: 'Iron Ball',   key: '7', color: '#5a6068', dark: '#2e3238', light: '#9aa2ac', mass: 3.0, break: 1.0,  r: 22,  desc: 'Heavy wrecker ball' },
  crate:  { name: 'Crate',       key: '8', color: '#a9743c', dark: '#6e4a22', light: '#d29a58', mass: 1.4, break: 0.25, size: 56, desc: 'Stackable box' },
};

export const TOOL_ORDER = ['wood', 'steel', 'wheel', 'balloon', 'rope', 'spring', 'ball', 'crate'];

export const CHALLENGES = {
  free:   { id: 'free',   name: 'Free Play',    goal: 'Build anything. Break everything. No limits.', time: 0 },
  bridge: { id: 'bridge', name: 'Bridge the Gap', goal: 'Bridge the gap so the iron ball rolls to the flag.', time: 0, gap: [760, 1040], flagX: 1140 },
  tower:  { id: 'tower',  name: 'Sky Tower',    goal: 'Build the tallest tower in 60s, then hold it 5s.', time: 60 },
  launch: { id: 'launch', name: 'Launch Lab',   goal: 'Launch the iron ball into the target ring.', time: 0, target: { x: 1330, y: 300, r: 55 } },
};

// Deterministic RNG (mulberry32) so ?shot= scenes render the same every run.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
