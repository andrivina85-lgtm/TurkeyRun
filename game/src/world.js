// The game's rules: the turkey runs, the farmer chases, obstacles and corn scroll in, and the
// run crosses three stages from the farmyard to the kitchen. One fixed-step update, no rendering
// here, so the same world can be played live, demoed behind the title, or driven by the
// screenshot autopilot.

import {
  CORN,
  FARMER,
  FEATHER,
  FIELD,
  OBSTACLES,
  PX_PER_M,
  RUN,
  SPAWN,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CATCH = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_CORN = 16;
export const EVENT_FEATHER = 32;
export const EVENT_HIDE = 64;
export const EVENT_SPOTTED = 128;
export const EVENT_TRIP = 256;
export const EVENT_STAGE = 512;
export const EVENT_SPRINT = 1024;
export const EVENT_JUMP = 2048;
export const EVENT_SLIDE = 4096;

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: RUN.lives,
    speed: RUN.startSpeed,
    stageIndex: 0,
    banner: { text: '', timer: 0 },
    message: '',
    messageTimer: 0,
    lastHit: null,
    combo: 0,
    comboTimer: 0,
    shake: 0,
    over: false,
    won: false,
    turkey: {
      y: FIELD.groundY,
      vy: 0,
      onGround: true,
      sliding: false,
      slideTimer: 0,
      hidden: false,
      hideTimer: 0,
      hideCooldown: 0,
      invuln: 0,
      coyote: 0,
      buffer: 0,
      stumble: 0,
      anim: 0,
      burst: 0,
    },
    farmer: {
      x: TURKEY.x - FARMER.startGap * PX_PER_M,
      mode: 'chase',
      timer: 0,
      telegraph: 0,
      tripAt: 18,
      weapon: STAGES[0].weapon,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    nextSpawnX: SPAWN.firstAt,
    nextHayAt: 14,
    nextSprintAt: 9999,
    knifeAt: 0,
  };

  function stage() {
    return STAGES[state.stageIndex];
  }

  function gapMetres() {
    return Math.max(0, (TURKEY.x - state.farmer.x - FARMER.width) / PX_PER_M);
  }

  function addParticles(x, y, count, kind, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-90, 90),
        vy: random.range(-220, -40),
        life: random.range(0.4, 0.9),
        max: 0.9,
        kind,
        color,
      });
    }
  }

  function say(text, seconds = 1.6) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function spawnObstacle(kind, x) {
    const def = OBSTACLES[kind];
    const ob = {
      kind,
      x,
      w: def.width,
      h: def.height,
      passed: false,
      haystack: kind === 'haybale' && random.next() < 0.4,
      state: kind === 'knife' ? 'telegraph' : 'ground',
      timer: kind === 'knife' ? 0.6 : 0,
      vy: 0,
      // A hanging pot dangles high enough to slide under; everything else stands on the ground.
      y: kind === 'pot' ? FIELD.groundY - 96 : FIELD.groundY - def.height,
    };
    if (kind === 'knife') {
      ob.y = -100;
      ob.targetX = x;
    }
    state.obstacles.push(ob);
    return ob;
  }

  function spawnCornArc(x, high) {
    const baseY = high ? FIELD.groundY - 170 : FIELD.groundY - 60;
    for (let i = 0; i < 3; i += 1) {
      state.pickups.push({
        kind: 'corn',
        x: x + i * 44,
        y: baseY - Math.sin((i / 2) * Math.PI) * 40,
        taken: false,
      });
    }
  }

  function spawnPattern() {
    const st = stage();
    const x = FIELD.width + 60;
    // The rightmost x this pattern spawns: the next pattern must wait until it has scrolled
    // clear, or two patterns' obstacles land on top of each other and no jump can clear both.
    let maxX = x;
    const roll = random.next();
    if (roll < 0.55) {
      const kind = random.pick(st.obstacles.filter((k) => k !== 'cornrow'));
      spawnObstacle(kind, x);
      if (random.next() < 0.45) spawnCornArc(x + 10, kind === 'fence' || kind === 'crate' || kind === 'oven');
    } else if (roll < 0.75) {
      // Two obstacles with a fair gap between them.
      const a = random.pick(st.obstacles.filter((k) => k !== 'cornrow'));
      const b = random.pick(st.obstacles.filter((k) => k !== 'cornrow'));
      spawnObstacle(a, x);
      maxX = x + random.range(520, 620);
      spawnObstacle(b, maxX);
      if (random.next() < 0.4) spawnCornArc(x + 120, false);
    } else if (roll < 0.9) {
      // A corn trail on the ground, sometimes with a low obstacle after it.
      spawnCornArc(x, false);
      if (random.next() < 0.5) {
        maxX = x + 320;
        spawnObstacle(random.pick(st.obstacles.filter((k) => k !== 'cornrow')), maxX);
      }
    } else {
      // A golden feather, high up: worth a jump.
      state.pickups.push({ kind: 'feather', x, y: FIELD.groundY - 190, taken: false });
    }
    state.nextSpawnX = FIELD.width + random.range(SPAWN.minGap, SPAWN.maxGap) + (maxX - x);
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY.x, y: t.y - h, w: TURKEY.width, h };
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hitObstacle(ob) {
    const t = state.turkey;
    if (t.invuln > 0 || t.hidden) return false;
    const box = turkeyBox();
    const obBox = { x: ob.x, y: ob.y, w: ob.w, h: ob.h };
    if (!overlap(box, obBox)) return false;
    const def = OBSTACLES[ob.kind];
    // A jump clears the obstacle when the turkey's feet are above its top (a few pixels of
    // grace for a good jump); a slide clears a hanging pot when the turkey is low.
    if (def.pass === 'jump' && t.y <= ob.y + 10) return false;
    if (def.pass === 'slide' && t.sliding) return false;
    return true;
  }

  function loseLife(cause) {
    const t = state.turkey;
    state.lives -= 1;
    state.combo = 0;
    t.invuln = RUN.invulnerableAfterHit;
    t.stumble = RUN.stumbleTime;
    state.shake = 0.35;
    addParticles(TURKEY.x + 30, t.y - 40, 14, 'feather', '#e8a33c');
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_OVER;
    }
    return cause;
  }

  function step(dt, input, demo) {
    let events = EVENT_NONE;
    const t = state.turkey;
    const f = state.farmer;
    state.time += dt;

    if (state.banner.timer > 0) state.banner.timer -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (t.invuln > 0) t.invuln -= dt;
    if (t.stumble > 0) t.stumble -= dt;
    if (t.hideCooldown > 0) t.hideCooldown -= dt;
    if (t.coyote > 0) t.coyote -= dt;
    if (t.buffer > 0) t.buffer -= dt;
    if (t.burst > 0) t.burst -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- speed and distance ---
    let cruise = Math.min(RUN.maxSpeed, RUN.startSpeed + state.distance * RUN.accelPerMetre);
    if (t.burst > 0) cruise *= 1.35;
    if (t.stumble > 0) cruise *= 0.4;
    state.speed = t.hidden ? 0 : cruise;
    if (!t.hidden && !state.over && !state.won) {
      state.distance += (state.speed * dt) / PX_PER_M;
      state.score += (state.speed * dt) / PX_PER_M;
    }

    // --- stages ---
    const nextStage = STAGES.findIndex((s) => state.distance >= s.from && state.distance < s.to);
    if (nextStage !== -1 && nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      f.weapon = STAGES[nextStage].weapon;
      state.banner = { text: STAGES[nextStage].name, timer: 2.4 };
      events |= EVENT_STAGE;
      if (nextStage === 2) state.nextSprintAt = state.time + 6;
    }

    // --- win ---
    if (!demo && !state.won && state.distance >= RUN.escapeDistance) {
      state.won = true;
      events |= EVENT_WIN;
      return events;
    }

    // --- turkey vertical movement ---
    if (input.jump) t.buffer = TURKEY.buffer;
    if (t.buffer > 0 && (t.onGround || t.coyote > 0) && !t.hidden) {
      t.vy = -TURKEY.jumpSpeed;
      t.onGround = false;
      t.coyote = 0;
      t.buffer = 0;
      t.sliding = false;
      events |= EVENT_JUMP;
    }
    if (input.slide && t.onGround && !t.hidden) {
      t.sliding = true;
      t.slideTimer = TURKEY.slideTime;
      events |= EVENT_SLIDE;
    }
    if (t.sliding) {
      t.slideTimer -= dt;
      // A slide runs its full time once started: ending it the moment the player releases
      // would stand the turkey up inside a pot that is still passing overhead.
      if (t.slideTimer <= 0) t.sliding = false;
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY) {
      if (!t.onGround && t.vy > 500) addParticles(TURKEY.x + 20, FIELD.groundY, 5, 'dust', '#d8c9b0');
      t.y = FIELD.groundY;
      t.vy = 0;
      t.onGround = true;
      t.coyote = TURKEY.coyote;
    } else if (t.vy > 0) {
      t.onGround = false;
    }
    t.anim += dt * (state.speed / 60);

    // --- hiding ---
    if (input.hide && !t.hidden && t.hideCooldown <= 0 && !demo) {
      const hay = state.obstacles.find((o) => o.haystack && Math.abs(o.x - TURKEY.x) < 110);
      if (hay && gapMetres() > FARMER.spotGap) {
        t.hidden = true;
        t.hideTimer = 0;
        events |= EVENT_HIDE;
      } else if (hay) {
        say('Too close! He would spot you!', 1.4);
        events |= EVENT_SPOTTED;
      }
    }
    if (t.hidden) {
      t.hideTimer += dt;
      if (input.jump || f.mode === 'walkpast') {
        t.hidden = false;
        t.hideCooldown = RUN.hideCooldown;
        t.burst = 1.2;
        t.vy = -TURKEY.jumpSpeed * 0.8;
        t.onGround = false;
      }
    }

    // --- farmer ---
    const farmerSpeed = cruise - FARMER.speedDeficit + (t.stumble > 0 ? FARMER.surge : 0);
    if (f.mode === 'chase') {
      if (t.hidden) {
        // The turkey is standing still in the haystack: the farmer runs at full speed.
        f.x += farmerSpeed * 0.9 * dt;
        if (f.x >= TURKEY.x - 130) {
          f.mode = 'search';
          f.timer = FARMER.searchTime;
        }
      } else {
        // The turkey is fixed on screen and the world scrolls past it: the farmer only
        // gains on the turkey when he runs faster than the turkey's cruise speed. A soft
        // rubber-band keeps him in view, about a settle-gap back: he closes in when the
        // turkey pulls far ahead and eases off when he gets too close, so the chase is
        // always visible without ever catching a clean run.
        const gapPx = TURKEY.x - f.x - FARMER.width;
        const rubber = Math.max(-60, Math.min(60, (gapPx - FARMER.settleGap * PX_PER_M) * 0.3));
        f.x += (farmerSpeed - state.speed + rubber) * dt;
      }
      // Kitchen sprints: telegraphed, then a burst.
      if (state.stageIndex === 2 && !demo && state.time >= state.nextSprintAt) {
        f.mode = 'sprint';
        f.telegraph = FARMER.sprintTelegraph;
        f.timer = FARMER.sprintTime;
        state.nextSprintAt = state.time + random.range(14, 20);
        events |= EVENT_SPRINT;
      }
      // Comic trip: the farmer sometimes trips over a pumpkin and loses ground.
      if (!demo && state.time >= f.tripAt) {
        f.tripAt = state.time + random.range(20, 32);
        if (random.next() < 0.55 && f.x > -80) {
          f.mode = 'trip';
          f.timer = 1.1;
          events |= EVENT_TRIP;
        }
      }
    } else if (f.mode === 'sprint') {
      if (f.telegraph > 0) {
        f.telegraph -= dt;
        f.x += (farmerSpeed - state.speed) * dt;
      } else {
        f.timer -= dt;
        f.x += (farmerSpeed + FARMER.sprintBonus - state.speed) * dt;
        if (f.timer <= 0) f.mode = 'chase';
      }
    } else if (f.mode === 'search') {
      f.timer -= dt;
      if (f.timer <= 0) {
        f.mode = 'walkpast';
        f.timer = 3;
      }
    } else if (f.mode === 'walkpast') {
      f.x += 130 * dt;
      f.timer -= dt;
      if (f.x > TURKEY.x + 260 || f.timer <= 0) {
        f.mode = 'chase';
        f.x = TURKEY.x - 20 * PX_PER_M;
      }
    } else if (f.mode === 'trip') {
      f.timer -= dt;
      f.x -= 60 * dt;
      if (f.timer <= 0) f.mode = 'chase';
    }

    // Caught: the farmer reaches the turkey (only while chasing or sprinting, never while
    // he is walking past a haystack the turkey hid in).
    if (!demo && !t.hidden && t.invuln <= 0 && (f.mode === 'chase' || f.mode === 'sprint') && f.x + FARMER.width >= TURKEY.x - 4) {
      events |= EVENT_CATCH;
      const ev = loseLife(EVENT_CATCH);
      events |= ev;
      if (!state.over) {
        f.x = TURKEY.x - 22 * PX_PER_M;
        f.mode = 'chase';
        t.burst = 2;
        say('RUN! He nearly had you!', 1.6);
      }
    }

    // --- spawning ---
    state.nextSpawnX -= state.speed * dt;
    if (state.nextSpawnX <= FIELD.width) spawnPattern();
    state.nextHayAt -= dt;
    if (state.nextHayAt <= 0) {
      state.nextHayAt = random.range(15, 24);
      // Only drop a haystack where it does not crowd another obstacle: every jump must
      // stay possible, so a haystack needs the same clear space as any obstacle.
      const clear = !state.obstacles.some((o) => Math.abs(o.x - (FIELD.width + 80)) < 400);
      if (clear) {
        const ob = spawnObstacle('haybale', FIELD.width + 80);
        ob.haystack = true;
      }
    }
    if (state.stageIndex === 2) {
      state.knifeAt -= dt;
      if (state.knifeAt <= 0) {
        state.knifeAt = random.range(4, 7);
        // A falling knife must land clear of other obstacles, or the pair is unjumpable.
        let target = TURKEY.x + random.range(500, 800);
        for (let tries = 0; tries < 3; tries += 1) {
          const crowded = state.obstacles.some((o) => Math.abs(o.x - target) < 400);
          if (!crowded) break;
          target += 420;
          if (tries === 2) target = 0;
        }
        if (target > 0) spawnObstacle('knife', target);
      }
    }

    // --- move and collide obstacles ---
    const scroll = state.speed * dt;
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = state.obstacles[i];
      if (ob.kind === 'knife' && ob.state === 'telegraph') {
        ob.timer -= dt;
        if (ob.timer <= 0) {
          ob.state = 'falling';
          ob.vy = 0;
        }
      } else if (ob.kind === 'knife' && ob.state === 'falling') {
        ob.vy += 3000 * dt;
        ob.y += ob.vy * dt;
        if (ob.y >= FIELD.groundY - ob.h) {
          ob.y = FIELD.groundY - ob.h;
          ob.state = 'landed';
          ob.timer = 1.5;
        }
      } else if (ob.kind === 'knife' && ob.state === 'landed') {
        ob.timer -= dt;
        if (ob.timer <= 0) {
          state.obstacles.splice(i, 1);
          continue;
        }
      }
      if (ob.kind === 'pumpkin') ob.x -= 60 * dt;
      ob.x -= scroll;
      if (ob.x + ob.w < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (!demo && !state.over && ob.state !== 'telegraph' && hitObstacle(ob)) {
        state.lastHit = { kind: ob.kind, x: ob.x, y: ob.y };
        const ev = loseLife(EVENT_HIT);
        events |= EVENT_HIT;
        events |= ev;
        state.obstacles.splice(i, 1);
        if (state.over) break;
        continue;
      }
      if (!ob.passed && ob.x + ob.w < TURKEY.x) {
        ob.passed = true;
        state.score += OBSTACLES[ob.kind].points;
      }
    }

    // --- pickups ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const p = state.pickups[i];
      p.x -= scroll;
      if (p.x < -40) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (!demo && !t.hidden) {
        const box = turkeyBox();
        const size = p.kind === 'corn' ? CORN.size : FEATHER.size;
        if (overlap(box, { x: p.x - size / 2, y: p.y - size / 2, w: size, h: size })) {
          if (p.kind === 'corn') {
            state.combo += 1;
            state.comboTimer = 3;
            const bonus = CORN.points * (state.combo >= CORN.comboAt ? 2 : 1);
            state.score += bonus;
            events |= EVENT_CORN;
          } else {
            state.score += FEATHER.points;
            if (state.lives < RUN.lives) state.lives += 1;
            addParticles(p.x, p.y, 10, 'star', '#ffd76a');
            events |= EVENT_FEATHER;
          }
          state.pickups.splice(i, 1);
        }
      }
    }

    // --- particles ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    if (!t.hidden && t.onGround && state.speed > 100 && random.next() < 0.25) {
      state.particles.push({
        x: TURKEY.x + 8,
        y: FIELD.groundY - 4,
        vx: random.range(-70, -20),
        vy: random.range(-60, -10),
        life: 0.5,
        max: 0.5,
        kind: 'dust',
        color: '#d8c9b0',
      });
    }

    // Farmer proximity warning.
    if (!demo && !t.hidden && gapMetres() < 8 && gapMetres() > 0 && state.messageTimer <= 0) {
      say("HE'S RIGHT BEHIND YOU!", 1.2);
    }

    return events;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = RUN.lives;
    state.speed = RUN.startSpeed;
    state.stageIndex = 0;
    state.banner = { text: 'The Farmyard', timer: 2 };
    state.message = '';
    state.messageTimer = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 0;
    state.over = false;
    state.won = false;
    const t = state.turkey;
    t.y = FIELD.groundY;
    t.vy = 0;
    t.onGround = true;
    t.sliding = false;
    t.hidden = false;
    t.hideCooldown = 0;
    t.invuln = 0;
    t.stumble = 0;
    t.burst = 0;
    const f = state.farmer;
    f.x = TURKEY.x - FARMER.startGap * PX_PER_M;
    f.mode = 'chase';
    f.timer = 0;
    f.telegraph = 0;
    f.tripAt = 18;
    f.weapon = STAGES[0].weapon;
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.nextSpawnX = SPAWN.firstAt;
    state.nextHayAt = 14;
    state.nextSprintAt = 9999;
    state.knifeAt = 3;
  }

  reset();

  return {
    state,
    step,
    reset,
    gapMetres,
    stage,
  };
}

export { STEP };
