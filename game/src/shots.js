// The screenshot scenes behind ?shot=start|play|kitchen|escaped. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot (jump the fences, slide under the
// pots, hide when the farmer is close, chase the corn), so the frame is what a short game really
// looks like and the same seed always gives the same frame.

import { FIELD, OBSTACLES, STEP, TURKEY } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const KITCHEN_TARGET = 1060;
const ESCAPE_LIMIT_SECONDS = 180;
const SAMPLE = 1 / 60;

/** The autopilot's decision for one step: jump, slide, hide, or nothing. */
function autopilot(state) {
  const t = state.turkey;
  const speed = state.speed || 380;
  const front = TURKEY.x + TURKEY.width;
  let nearest = null;
  let nearestDist = Infinity;
  for (const ob of state.obstacles) {
    if (ob.x + ob.w < TURKEY.x - 10) continue;
    const d = ob.x - front;
    if (d < nearestDist) {
      nearestDist = d;
      nearest = ob;
    }
  }
  const input = { jump: false, slide: false, hide: false, slideHeld: false };
  if (t.hidden) return input;
  // Hide when the farmer is closing in and a haystack is right here.
  const gap = (TURKEY.x - state.farmer.x - 58) / 12;
  if (gap < 10 && t.hideCooldown <= 0) {
    const hay = state.obstacles.find((o) => o.haystack && Math.abs(o.x - TURKEY.x) < 110);
    if (hay) {
      input.hide = true;
      return input;
    }
  }
  if (!nearest) {
    // No obstacle ahead: jump for a feather floating above.
    for (const p of state.pickups) {
      if (p.kind === 'feather' && p.x > front && p.x - front < speed * 0.3 && t.onGround) {
        input.jump = true;
        return input;
      }
    }
    return input;
  }
  const def = OBSTACLES[nearest.kind];
  // Pumpkins roll toward the turkey, so they close the gap faster than a static obstacle.
  const approach = speed + (nearest.kind === 'pumpkin' ? 60 : 0);
  // Jump late, near the apex of the arc: the overlap with the obstacle then sits inside
  // the part of the jump where the turkey's feet are above it. Pressing jump while still
  // airborne is fine: the world's jump buffer fires it on landing.
  const reactAt = approach * 0.22;
  if (nearest.kind === 'knife' && nearest.state === 'telegraph') {
    // Jump over the spot just as the knife lands.
    if (nearestDist > 0 && nearestDist < reactAt + 40) input.jump = true;
    return input;
  }
  if (def.pass === 'jump') {
    // Only jump for an obstacle still ahead: pressing jump for one already being passed
    // would queue a buffered jump on landing, far too early for the next obstacle.
    if (nearestDist > 0 && nearestDist < reactAt) input.jump = true;
  } else if (def.pass === 'slide') {
    if (nearestDist > 0 && nearestDist < reactAt) {
      input.slide = true;
      input.slideHeld = true;
    }
  }
  return input;
}

/**
 * Set `world` to the named scene (start, play, kitchen or escaped; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'kitchen' && name !== 'escaped') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(state), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(state), false);
      if (events & EVENT_OVER) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(state.score) };
  }
  if (name === 'kitchen') {
    for (let i = 0; i < ESCAPE_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(state), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      if (state.distance >= KITCHEN_TARGET) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(state.score) };
  }
  // escaped: play until the turkey wins (or the limit, which a good pilot never needs).
  for (let i = 0; i < ESCAPE_LIMIT_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, autopilot(state), false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  return { screen: state.won ? SCREEN_WIN : SCREEN_PLAY, best: Math.floor(state.score) };
}

export { SAMPLE };
