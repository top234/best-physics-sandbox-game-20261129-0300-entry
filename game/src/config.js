// SKYHOOK tuning, part catalogue and challenge definitions.
// One clear job: every number the game balances lives here.
export const CFG = {
  W: 1280, H: 720,
  GROUND_Y: 640,          // screen y of the grass line
  PIXELS_PER_METER: 6,    // altitude display scale
  GRAVITY: 0.42,
  AIR_DRAG: 0.995,
  WIND_MAX: 0.14,
  WIND_CHANGE_MS: 9000,
  CONSTRAINT_ITERS: 4,
  SNAP_DIST: 30,          // weld snapping radius
  BEAM_LEN: 78,
  TOOLBAR_H: 92,
  HUD_H: 64,
};
export const PART_DEFS = [
  { id: 'wood',   key: '1', label: 'WOOD',    color: '#b5772f', dark: '#7d4f1a', tip: 'Light beam — drag to place' },
  { id: 'steel',  key: '2', label: 'STEEL',   color: '#8fa3b8', dark: '#5a6b7d', tip: 'Heavy strong beam' },
  { id: 'balloon',key: '3', label: 'BALLOON', color: '#ff5a3c', dark: '#c22e16', tip: 'Lifts your machine up' },
  { id: 'prop',   key: '4', label: 'PROP',    color: '#ffc81e', dark: '#b98a00', tip: 'Spins and pushes forward' },
  { id: 'rocket', key: '5', label: 'ROCKET',  color: '#d7dee8', dark: '#7c8896', tip: 'Big burst of thrust' },
  { id: 'cannon', key: '6', label: 'CANNON',  color: '#2b2f36', dark: '#101216', tip: 'Fires iron balls (F to fire)' },
  { id: 'wheel',  key: '7', label: 'WHEEL',   color: '#22262c', dark: '#0c0e11', tip: 'Landing gear — rolls' },
  { id: 'rope',   key: '8', label: 'ROPE',    color: '#e8d9a0', dark: '#a08c4e', tip: 'Drag between two points' },
  { id: 'spring', key: '9', label: 'SPRING',  color: '#37c8ab', dark: '#14705e', tip: 'Bouncy connector' },
  { id: 'crate',  key: '0', label: 'CRATE',   color: '#a06a2c', dark: '#6b4313', tip: 'Heavy cargo to lift' },
  { id: 'erase',  key: 'x', label: 'ERASE',   color: '#e33e5f', dark: '#8f1d33', tip: 'Click a part to remove it' },
  { id: 'grab',   key: 'v', label: 'GRAB',    color: '#4aa3ff', dark: '#1d5fa8', tip: 'Drag parts while flying' },
];
export const CHALLENGES = [
  { id: 'free',   name: 'FREE PLAY',    goal: 'Build anything. Fly it. Crash it. No limits.', target: 0 },
  { id: 'aloft',  name: 'STAY ALOFT',   goal: 'Keep a machine in the air for 20 seconds.', target: 20 },
  { id: 'rings',  name: 'RING RUN',     goal: 'Fly through all 3 golden rings.', target: 3 },
  { id: 'lifter', name: 'HEAVY LIFTER', goal: 'Lift the cargo crate to 100 m and hold 5 s.', target: 100 },
];
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
