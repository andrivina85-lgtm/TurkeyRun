// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Turkey Run: a side-scrolling escape. The turkey runs right, the farmer chases from the left,
// and the run crosses three stages: the farmyard, the barn and the kitchen.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels per metre, used to turn the farmer's gap in metres into a screen position. */
export const PX_PER_M = 12;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 76,
  slideHeight: 40,
  jumpSpeed: 1300,
  gravity: 3200,
  coyote: 0.1,
  buffer: 0.3,
  slideTime: 0.55,
};

export const FARMER = {
  width: 58,
  height: 96,
  /** How far behind the turkey the farmer starts, in metres. */
  startGap: 16,
  /** How far behind the turkey the farmer settles, in metres: close enough to stay visible. */
  settleGap: 16,
  /** The farmer is a little slower than the turkey's cruise speed, so a clean run pulls away. */
  speedDeficit: 8,
  /** When the turkey stumbles, the farmer surges this much faster for a moment. */
  surge: 150,
  surgeTime: 1.0,
  /** During a sprint the farmer gains this much speed (telegraphed first). */
  sprintBonus: 200,
  sprintTelegraph: 0.7,
  sprintTime: 1.2,
  /** How long the farmer searches a haystack the turkey hid in. */
  searchTime: 2.2,
  /** Gap under which the farmer is close enough to spot a hiding turkey. */
  spotGap: 6,
  /** Gap under which the turkey is caught. */
  catchGap: 0.5,
};

export const RUN = {
  startSpeed: 380,
  maxSpeed: 620,
  /** Speed gained per metre of distance, in px/s. */
  accelPerMetre: 0.16,
  lives: 3,
  /** Distance, in metres, at which the turkey escapes Thanksgiving. */
  escapeDistance: 1500,
  invulnerableAfterHit: 1.6,
  stumbleTime: 0.6,
  /** While hidden the turkey loses this many metres of lead a second (time passes). */
  hideCost: 0,
  hideCooldown: 4,
};

export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 500,
    sky: ['#ffd98a', '#ff9e5e'],
    hill: '#c98a4b',
    ground: '#b5773a',
    grass: '#7da05c',
    accent: '#e86a33',
    obstacles: ['fence', 'haybale', 'pumpkin', 'cornrow'],
    weapon: 'pitchfork',
  },
  {
    name: 'The Barn',
    from: 500,
    to: 1000,
    sky: ['#e8b06a', '#a85f3c'],
    hill: '#8a5a34',
    ground: '#6e4a2c',
    grass: '#8a7a3c',
    accent: '#d9a441',
    obstacles: ['crate', 'pot', 'haybale', 'fence', 'cornrow'],
    weapon: 'rolling pin',
  },
  {
    name: 'The Kitchen',
    from: 1000,
    to: 1500,
    sky: ['#f2c14e', '#c65a35'],
    hill: '#7a3a28',
    ground: '#a34a2e',
    grass: '#c98a4b',
    accent: '#e5534b',
    obstacles: ['oven', 'knife', 'pot', 'crate', 'cornrow'],
    weapon: 'carving knife',
  },
];

/** Obstacle shapes: how tall they are, how to pass them, and how much room they need. */
export const OBSTACLES = {
  fence: { width: 46, height: 72, pass: 'jump', points: 5 },
  haybale: { width: 74, height: 62, pass: 'jump', points: 5 },
  pumpkin: { width: 52, height: 52, pass: 'jump', points: 5, rolls: true },
  crate: { width: 64, height: 78, pass: 'jump', points: 5 },
  pot: { width: 58, height: 46, pass: 'slide', points: 5, hangs: true },
  oven: { width: 92, height: 96, pass: 'jump', points: 10 },
  knife: { width: 30, height: 84, pass: 'jump', points: 10, falls: true },
};

export const CORN = { size: 26, points: 10, comboAt: 5 };
export const FEATHER = { size: 30, points: 150 };

/** Minimum gap, in pixels, between two obstacles so every jump stays possible.
 * A jump lasts about 0.81 s, so at top speed (620 px/s) the turkey needs ~500 px between
 * consecutive obstacles; the gaps below keep that margin at every speed. */
export const SPAWN = { minGap: 520, maxGap: 680, firstAt: 900 };

export const PALETTE = {
  text: '#2b1a10',
  panel: '#fff3d6',
  panelEdge: '#8a5a34',
  heart: '#e5534b',
  heartEmpty: '#d8c9b0',
  warn: '#c0392b',
  button: '#e86a33',
  buttonEdge: '#9c3d12',
  turkey: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c65a35', '#8a5230'],
  head: '#e8e2d4',
  wattle: '#e5534b',
  beak: '#e8a33c',
  farmerShirt: '#c0392b',
  farmerPants: '#3a5a8a',
  farmerHat: '#d9b36a',
  corn: '#f2c94c',
  feather: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
