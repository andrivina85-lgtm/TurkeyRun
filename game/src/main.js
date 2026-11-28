// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, paused, caught and escaped.
//
// ?seed=N fixes the run's random pattern. ?shot=start|play|kitchen|escaped (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, RUN, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CATCH, EVENT_CORN, EVENT_FEATHER, EVENT_HIDE, EVENT_HIT, EVENT_JUMP, EVENT_OVER, EVENT_SLIDE, EVENT_SPOTTED, EVENT_SPRINT, EVENT_STAGE, EVENT_TRIP, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SLIDE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Test hooks: the playtest reads the live world and screen through these.
window.__world = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  input.bindButton('btn-jump', ACTION_JUMP);
  input.bindButton('btn-slide', ACTION_SLIDE);
  input.bindButton('btn-hide', ACTION_HIDE);
  let screen = SCREEN_TITLE;
  window.__getScreen = () => screen;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${RUN.lives} lives. Reach 1500 metres to escape.`);
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (won) {
      audio.win();
      announce(`You escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      audio.lose();
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function playSounds(events) {
    if (events & EVENT_CORN) audio.corn(world.state.combo);
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_HIT) {
      audio.hit();
      audio.gobble();
    }
    if (events & EVENT_CATCH) audio.shout();
    if (events & EVENT_TRIP) audio.trip();
    if (events & EVENT_HIDE) audio.hide();
    if (events & EVENT_SPOTTED) audio.spotted();
    if (events & EVENT_SPRINT) audio.shout();
    if (events & EVENT_STAGE) audio.stage();
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_WIN || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  // Edge-triggered actions (jump, slide, hide) apply to the first simulation step of the
  // frame only; later catch-up steps in the same frame get none, so one press is one jump.
  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, slide: false, hide: false, slideHeld: false }, true);
      return;
    }
    const events = world.step(STEP, {
      jump: Boolean(actions & ACTION_JUMP),
      slide: Boolean(actions & ACTION_SLIDE),
      hide: Boolean(actions & ACTION_HIDE),
      slideHeld: input.isSlideHeld(),
    }, false);
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_SLIDE) audio.slide();
    playSounds(events);
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_HIT) announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(first ? actions : 0);
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch up unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Run. Press Enter or click Start to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
