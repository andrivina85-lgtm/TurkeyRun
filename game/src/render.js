// Every pixel of Turkey Run: the autumn farm, the barn, the kitchen, the turkey, the farmer,
// the obstacles, the HUD and the screens. All art is drawn with canvas paths, nothing is loaded
// from a file, so the game looks the same offline as it does on the judge's machine.

import { FIELD, FONT, OBSTACLES, PALETTE, PX_PER_M, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  function text(str, x, y, size, color, align = 'left', weight = 'bold') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function drawSky(state) {
    const st = STAGES[state.stageIndex];
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, st.sky[0]);
    g.addColorStop(1, st.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun.
    ctx.fillStyle = '#fff2b0';
    ellipse(1080, 110, 52, 52);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 242, 176, 0.35)';
    ellipse(1080, 110, 78, 78);
    ctx.fill();
    // Clouds drifting with the world.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - state.distance * 8) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 42;
      ellipse(cx, cy, 56, 20);
      ctx.fill();
      ellipse(cx + 34, cy + 6, 40, 16);
      ctx.fill();
      ellipse(cx - 36, cy + 8, 36, 14);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const st = STAGES[state.stageIndex];
    ctx.fillStyle = st.hill;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 90 - Math.sin((x + state.distance * 6) * 0.008) * 46;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Fence posts marching past, and stage scenery.
    ctx.fillStyle = '#7a4a26';
    const off = (state.distance * 12) % 120;
    for (let x = -off; x < FIELD.width; x += 120) {
      ctx.fillRect(x, FIELD.groundY - 74, 10, 74);
    }
    ctx.fillRect(0, FIELD.groundY - 66, FIELD.width, 8);
    if (state.stageIndex === 1) {
      // A barn silhouette on the hill.
      ctx.fillStyle = '#5a3220';
      ctx.fillRect(980, FIELD.groundY - 210, 180, 130);
      ctx.beginPath();
      ctx.moveTo(960, FIELD.groundY - 208);
      ctx.lineTo(1070, FIELD.groundY - 290);
      ctx.lineTo(1180, FIELD.groundY - 208);
      ctx.closePath();
      ctx.fill();
    }
    if (state.stageIndex === 2) {
      // Kitchen window with warm light, and a chimney.
      ctx.fillStyle = '#5a2a1c';
      ctx.fillRect(90, FIELD.groundY - 240, 150, 150);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(110, FIELD.groundY - 220, 110, 110);
      ctx.fillStyle = '#5a2a1c';
      ctx.fillRect(158, FIELD.groundY - 220, 10, 110);
      ctx.fillRect(110, FIELD.groundY - 170, 110, 10);
    }
  }

  function drawGround(state) {
    const st = STAGES[state.stageIndex];
    ctx.fillStyle = st.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = st.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Ground texture scrolling past.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    const off = (state.distance * 12) % 90;
    for (let x = -off; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY + 30, 46, 6);
      ctx.fillRect(x + 24, FIELD.groundY + 56, 30, 5);
    }
    if (state.stageIndex === 2) {
      // Kitchen floor tiles.
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 3;
      for (let x = -((state.distance * 12) % 80); x < FIELD.width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY);
        ctx.lineTo(x - 40, FIELD.height);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY + 40);
      ctx.lineTo(FIELD.width, FIELD.groundY + 40);
      ctx.stroke();
    }
  }

  function drawTurkey(state, screen) {
    const t = state.turkey;
    if (t.hidden) {
      // Only the tail feathers poke out of the haystack.
      const hay = state.obstacles.find((o) => o.haystack && Math.abs(o.x - TURKEY.x) < 110);
      const hx = hay ? hay.x + hay.w / 2 : TURKEY.x + 30;
      const hy = hay ? hay.y : FIELD.groundY - 60;
      ctx.save();
      ctx.translate(hx, hy + 6);
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.rotate((i - 1) * 0.45);
        ctx.fillStyle = PALETTE.tail[i + 1];
        ellipse(0, -26, 9, 26);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    const blink = t.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const run = Math.sin(t.anim * 10);
    const squash = t.onGround ? 1 + Math.sin(t.anim * 10) * 0.04 : 1.1;
    const cx = TURKEY.x + TURKEY.width / 2;
    const feetY = t.y;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    ctx.save();
    ctx.translate(cx, feetY);
    ctx.scale(1, squash);
    // Legs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legSwing = t.onGround ? run * 14 : 8;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -14);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.translate(-14, -h + 26);
      ctx.rotate(-0.9 + i * 0.45 + Math.sin(t.anim * 6 + i) * 0.05);
      ctx.fillStyle = PALETTE.tail[i];
      ellipse(0, -26, 10, 28);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ellipse(0, -34, 4, 10);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkey;
    ellipse(6, -h + 34, 34, h / 2 - 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(6, -h + 44, 26, 10);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6e3f22';
    ctx.save();
    ctx.translate(2, -h + 36);
    ctx.rotate(t.sliding ? -0.9 : run * 0.15);
    ellipse(0, 0, 18, 10);
    ctx.fill();
    ctx.restore();
    if (!t.sliding) {
      // Neck and head.
      ctx.strokeStyle = PALETTE.turkey;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(26, -h + 22);
      ctx.quadraticCurveTo(40, -h + 2, 34, -h - 6);
      ctx.stroke();
      ctx.fillStyle = PALETTE.head;
      ellipse(36, -h - 10, 15, 14);
      ctx.fill();
      // Panicked eye when the farmer is close.
      const scared = state.farmer.x > TURKEY.x - 220;
      ctx.fillStyle = '#1c1c1c';
      ellipse(41, -h - 13, scared ? 5 : 3.5, scared ? 6 : 3.5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ellipse(42.5, -h - 15, 1.6, 1.6);
      ctx.fill();
      // Beak and wattle.
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(48, -h - 12);
      ctx.lineTo(62, -h - 7);
      ctx.lineTo(48, -h - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.wattle;
      ellipse(44, -h + 2, 5, 8);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    void screen;
  }

  function drawFarmer(state) {
    const f = state.farmer;
    if (f.x < -140 || f.x > FIELD.width + 60) return;
    const run = Math.sin(state.time * 11);
    const cx = f.x + 29;
    const feetY = FIELD.groundY;
    ctx.save();
    ctx.translate(cx, feetY);
    if (f.mode === 'trip') ctx.rotate(-0.5);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const swing = f.mode === 'search' ? 0 : run * 16;
    ctx.beginPath();
    ctx.moveTo(-6, -40);
    ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(8, -40);
    ctx.lineTo(8 - swing, 0);
    ctx.stroke();
    // Body: red shirt, blue overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(-22, -86, 44, 48, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerPants;
    ctx.fillRect(-20, -58, 40, 22);
    ctx.fillStyle = '#d9b36a';
    ctx.fillRect(-20, -58, 40, 6);
    // Arm holding the weapon, raised when sprinting.
    const armUp = f.mode === 'sprint' && f.telegraph <= 0;
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(16, -74);
    ctx.lineTo(34, armUp ? -104 : -66);
    ctx.stroke();
    drawWeapon(f.weapon, 34, armUp ? -108 : -70);
    // Head with straw hat.
    ctx.fillStyle = '#e8b98a';
    ellipse(4, -98, 15, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(4, -108, 24, 7);
    ctx.fill();
    ctx.fillRect(-8, -126, 24, 18);
    ctx.fill();
    // Angry eyes and moustache.
    ctx.fillStyle = '#1c1c1c';
    ellipse(10, -100, 2.6, 3.4);
    ctx.fill();
    ellipse(18, -100, 2.6, 3.4);
    ctx.fill();
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -106);
    ctx.lineTo(14, -103);
    ctx.moveTo(20, -103);
    ctx.lineTo(14, -106);
    ctx.stroke();
    ctx.fillStyle = '#6e4a26';
    ellipse(13, -90, 8, 3.5);
    ctx.fill();
    ctx.restore();
    // Speech bubbles.
    if (f.mode === 'sprint' && f.telegraph > 0) bubble(f.x + 20, FIELD.groundY - 150, 'GOTCHA!', '#c0392b');
    if (f.mode === 'search') bubble(f.x + 20, FIELD.groundY - 150, 'Where did it go?', '#5a4632');
    if (f.mode === 'trip') bubble(f.x + 20, FIELD.groundY - 150, 'OOF!', '#5a4632');
  }

  function bubble(x, y, label, color) {
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    const w = ctx.measureText(label).width + 100;
    void w;
    const bw = label.length * 11 + 24;
    rr(x, y, bw, 40, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 38);
    ctx.lineTo(x + 26, y + 54);
    ctx.lineTo(x + 34, y + 38);
    ctx.closePath();
    ctx.fillStyle = '#fffdf5';
    ctx.fill();
    text(label, x + bw / 2, y + 27, 19, color, 'center');
  }

  function drawWeapon(kind, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'pitchfork') {
      ctx.strokeStyle = '#8a8f98';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -34);
      ctx.moveTo(-8, -26);
      ctx.lineTo(-8, -40);
      ctx.moveTo(8, -26);
      ctx.lineTo(8, -40);
      ctx.moveTo(-8, -26);
      ctx.lineTo(8, -26);
      ctx.stroke();
      ctx.strokeStyle = '#7a4a26';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 26);
      ctx.stroke();
    } else if (kind === 'rolling pin') {
      ctx.fillStyle = '#d9b36a';
      rr(-20, -8, 40, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(-26, -5, 7, 10);
      ctx.fillRect(19, -5, 7, 10);
    } else {
      // Carving knife.
      ctx.fillStyle = '#c9ced6';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(34, -2);
      ctx.lineTo(34, 6);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-14, -5, 14, 12);
    }
    ctx.restore();
  }

  function drawObstacle(ob, state) {
    const gy = FIELD.groundY;
    if (ob.kind === 'fence') {
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(ob.x, ob.y, 8, ob.h);
      ctx.fillRect(ob.x + ob.w - 8, ob.y, 8, ob.h);
      ctx.fillRect(ob.x - 4, ob.y + 8, ob.w + 8, 9);
      ctx.fillRect(ob.x - 4, ob.y + 34, ob.w + 8, 9);
    } else if (ob.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2);
      ctx.fill();
      ctx.strokeStyle = '#b5773a';
      ctx.lineWidth = 3;
      ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 8, ob.h / 2 - 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(181, 119, 58, 0.7)';
      ctx.beginPath();
      ctx.moveTo(ob.x + 10, ob.y + 14);
      ctx.lineTo(ob.x + ob.w - 10, ob.y + 14);
      ctx.moveTo(ob.x + 8, ob.y + ob.h - 14);
      ctx.lineTo(ob.x + ob.w - 8, ob.y + ob.h - 14);
      ctx.stroke();
      if (ob.haystack) {
        text('H — hide!', ob.x + ob.w / 2, ob.y - 12, 17, '#5a3220', 'center');
      }
    } else if (ob.kind === 'pumpkin') {
      ctx.fillStyle = '#e86a33';
      ellipse(ob.x + ob.w / 2, gy - ob.h / 2, ob.w / 2, ob.h / 2);
      ctx.fill();
      ctx.strokeStyle = '#c65a35';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(ob.x + ob.w / 2 + i * 12, gy - ob.h / 2, 10, ob.h / 2 - 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#7da05c';
      ctx.fillRect(ob.x + ob.w / 2 - 3, gy - ob.h - 6, 6, 12);
    } else if (ob.kind === 'crate') {
      ctx.fillStyle = '#a5713d';
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = '#7a4a26';
      ctx.lineWidth = 4;
      ctx.strokeRect(ob.x + 2, ob.y + 2, ob.w - 4, ob.h - 4);
      ctx.beginPath();
      ctx.moveTo(ob.x + 2, ob.y + 2);
      ctx.lineTo(ob.x + ob.w - 2, ob.y + ob.h - 2);
      ctx.moveTo(ob.x + ob.w - 2, ob.y + 2);
      ctx.lineTo(ob.x + 2, ob.y + ob.h - 2);
      ctx.stroke();
    } else if (ob.kind === 'pot') {
      // Hangs from a branch: slide under it.
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ob.x + ob.w / 2, 0);
      ctx.lineTo(ob.x + ob.w / 2, ob.y);
      ctx.stroke();
      ctx.fillStyle = '#3a3f4a';
      rr(ob.x, ob.y, ob.w, ob.h, 10);
      ctx.fill();
      ctx.fillStyle = '#565d6b';
      ellipse(ob.x + ob.w / 2, ob.y + 6, ob.w / 2 - 4, 8);
      ctx.fill();
      text('SLIDE!', Math.max(ob.x + ob.w / 2, 44), ob.y - 10, 16, '#fff3d6', 'center');
    } else if (ob.kind === 'oven') {
      ctx.fillStyle = '#4a4f58';
      rr(ob.x, ob.y, ob.w, ob.h, 8);
      ctx.fill();
      ctx.fillStyle = '#2b2f36';
      rr(ob.x + 10, ob.y + 14, ob.w - 20, 44, 6);
      ctx.fill();
      // Fire glow, flickering.
      const flick = 0.7 + Math.sin(state.time * 9 + ob.x) * 0.3;
      ctx.fillStyle = `rgba(255, 140, 40, ${0.55 + flick * 0.3})`;
      ellipse(ob.x + ob.w / 2, ob.y + 36, 22, 14);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ellipse(ob.x + ob.w / 2, ob.y + 40, 12, 8);
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(ob.x + 8, ob.y + 66, ob.w - 16, 8);
      ctx.fillStyle = '#e5534b';
      ellipse(ob.x + ob.w / 2, ob.y + 82, 6, 6);
      ctx.fill();
    } else if (ob.kind === 'knife') {
      if (ob.state === 'telegraph') {
        // Warning shadow and glint where it will land (its current x, scrolling with the world).
        ctx.fillStyle = 'rgba(192, 57, 43, 0.35)';
        ellipse(ob.x + 15, gy + 4, 26, 7);
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        text('!', ob.x + 15, gy - 96, 34, '#c0392b', 'center');
        const glint = 0.5 + Math.sin(state.time * 14) * 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${glint})`;
        ctx.fillRect(ob.x + 8, 40, 14, 26);
      } else {
        // Blade stuck in the ground at a jaunty angle.
        ctx.save();
        ctx.translate(ob.x + 15, ob.y + ob.h);
        ctx.rotate(0.35);
        ctx.fillStyle = '#c9ced6';
        ctx.beginPath();
        ctx.moveTo(-7, -ob.h);
        ctx.lineTo(7, -ob.h);
        ctx.lineTo(0, -ob.h - 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-7, -ob.h, 14, ob.h);
        ctx.fillStyle = '#7a4a26';
        ctx.fillRect(-8, -ob.h - 16, 16, 18);
        ctx.restore();
      }
    }
  }

  function drawPickups(state) {
    for (const p of state.pickups) {
      if (p.kind === 'corn') {
        const bob = Math.sin(state.time * 5 + p.x * 0.05) * 3;
        ctx.fillStyle = PALETTE.corn;
        ellipse(p.x, p.y + bob, 11, 15);
        ctx.fill();
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(p.x - 6, p.y + bob + i * 7);
          ctx.lineTo(p.x + 6, p.y + bob + i * 7);
          ctx.stroke();
        }
        ctx.fillStyle = '#7da05c';
        ctx.beginPath();
        ctx.moveTo(p.x - 8, p.y + bob + 12);
        ctx.lineTo(p.x - 14, p.y + bob + 22);
        ctx.lineTo(p.x - 2, p.y + bob + 16);
        ctx.closePath();
        ctx.fill();
      } else {
        const bob = Math.sin(state.time * 4 + p.x * 0.03) * 5;
        ctx.fillStyle = PALETTE.feather;
        ctx.save();
        ctx.translate(p.x, p.y + bob);
        ctx.rotate(Math.sin(state.time * 3) * 0.2);
        ellipse(0, 0, 9, 18);
        ctx.fill();
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 16);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = 'rgba(255, 215, 106, 0.4)';
        ellipse(p.x, p.y + bob, 22, 26);
        ctx.fill();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === 'feather') {
        ctx.fillStyle = p.color;
        ellipse(p.x, p.y, 6, 3);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ellipse(p.x, p.y, 5, 5);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ellipse(p.x, p.y, 7, 5);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHUD(state, best) {
    // Top panel.
    ctx.fillStyle = 'rgba(255, 243, 214, 0.92)';
    rr(16, 14, 1248, 62, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`SCORE ${Math.floor(state.score)}`, 36, 44, 26, PALETTE.text);
    text(`BEST ${Math.max(best, Math.floor(state.score))}`, 36, 66, 15, '#8a7a5c');
    // Distance progress: farmyard, barn, kitchen, escape at 1500 m.
    const prog = Math.min(1, state.distance / 1500);
    const bx = 330;
    const bw = 560;
    ctx.fillStyle = '#e3d3ae';
    rr(bx, 30, bw, 18, 9);
    ctx.fill();
    ctx.fillStyle = STAGES[state.stageIndex].accent;
    rr(bx, 30, Math.max(18, bw * prog), 18, 9);
    ctx.fill();
    ctx.fillStyle = '#8a7a5c';
    for (const s of STAGES) {
      const sx = bx + (s.from / 1500) * bw;
      ctx.fillRect(sx, 26, 2, 26);
    }
    text(`${Math.floor(state.distance)} m / 1500 m`, bx + bw / 2, 68, 15, '#8a7a5c', 'center');
    text(STAGES[state.stageIndex].name, bx + bw + 18, 44, 20, PALETTE.text);
    // Lives.
    for (let i = 0; i < 3; i += 1) {
      const hx = 1090 + i * 44;
      ctx.fillStyle = i < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      ellipse(hx, 40, 13, 12);
      ctx.fill();
      ellipse(hx + 11, 40, 13, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 10, 44);
      ctx.lineTo(hx + 24, 44);
      ctx.lineTo(hx + 7, 64);
      ctx.closePath();
      ctx.fill();
    }
    // Farmer gap warning (only while he is actually chasing).
    const gap = Math.max(0, (TURKEY.x - state.farmer.x - 58) / PX_PER_M);
    if ((state.farmer.mode === 'chase' || state.farmer.mode === 'sprint') && state.farmer.x > -60 && gap < 25) {
      const urgent = gap < 8;
      ctx.fillStyle = urgent ? 'rgba(192, 57, 43, 0.92)' : 'rgba(90, 70, 50, 0.85)';
      rr(16, 88, 250, 40, 10);
      ctx.fill();
      text(urgent ? 'FARMER RIGHT BEHIND!' : `FARMER ${gap.toFixed(0)} m BEHIND`, 30, 115, 18, '#ffffff');
    }
    if (state.combo >= 2) {
      text(`CORN x${state.combo}`, 1248 - 16, 130, 20, '#b5773a', 'right');
    }
    // Stage banner.
    if (state.banner.timer > 0) {
      const a = Math.min(1, state.banner.timer);
      ctx.globalAlpha = a;
      text(state.banner.text, FIELD.width / 2, 190, 54, '#fff3d6', 'center');
      ctx.globalAlpha = a * 0.6;
      text(state.banner.text, FIELD.width / 2 + 3, 193, 54, '#5a3220', 'center');
      ctx.globalAlpha = 1;
    }
    // Floating message.
    if (state.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      text(state.message, FIELD.width / 2, 250, 30, '#fff3d6', 'center');
      ctx.globalAlpha = 1;
    }
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(43, 26, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    rr(290, 150, 700, 420, 20);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(title, FIELD.width / 2, 230, 58, accent, 'center');
    let y = 290;
    for (const line of lines) {
      text(line, FIELD.width / 2, y, 24, PALETTE.text, 'center', 'normal');
      y += 40;
    }
    return y;
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawHills(state);
    drawGround(state);
    for (const ob of state.obstacles) drawObstacle(ob, state);
    drawPickups(state);
    drawTurkey(state, SCREEN_TITLE);
    drawFarmer(state);
    ctx.fillStyle = 'rgba(43, 26, 16, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('TURKEY RUN', FIELD.width / 2, 190, 92, '#fff3d6', 'center');
    text('TURKEY RUN', FIELD.width / 2 + 4, 194, 92, '#c65a35', 'center');
    text('Thanksgiving Escape', FIELD.width / 2, 240, 34, '#ffd76a', 'center');
    text('The farmer wants dinner. You are dinner. RUN.', FIELD.width / 2, 292, 22, '#fff3d6', 'center', 'normal');
    ctx.fillStyle = '#e86a33';
    rr(FIELD.width / 2 - 150, 330, 300, 64, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.buttonEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text('▶  START THE RUN', FIELD.width / 2, 372, 26, '#ffffff', 'center');
    text('SPACE / CLICK — jump      ↓ / S — slide      H — hide in a haystack', FIELD.width / 2, 448, 20, '#fff3d6', 'center', 'normal');
    text('P — pause      M — sound on/off      R — restart', FIELD.width / 2, 478, 20, '#fff3d6', 'center', 'normal');
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, 530, 22, '#ffd76a', 'center');
    text('Dodge fences, ovens and falling knives. Grab the corn. Reach 1500 m and escape!', FIELD.width / 2, 580, 20, '#fff3d6', 'center', 'normal');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(43, 26, 16, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 340, 64, '#fff3d6', 'center');
    text('Press P or ENTER to keep running', FIELD.width / 2, 400, 24, '#fff3d6', 'center', 'normal');
  }

  function drawOver(state, best) {
    const y = panel('CAUGHT!', [
      `The farmer got you at ${Math.floor(state.distance)} m.`,
      `Score: ${Math.floor(state.score)}      Best: ${Math.max(best, Math.floor(state.score))}`,
      '',
      'Press ENTER or R to run again.',
    ], '#c0392b');
    void y;
  }

  function drawWin(state, best) {
    const y = panel('YOU ESCAPED!', [
      '1,500 metres — Thanksgiving is safe… for this turkey.',
      `Score: ${Math.floor(state.score)}      Best: ${Math.max(best, Math.floor(state.score))}`,
      '',
      'Press ENTER or R to run again.',
    ], '#2e7d32');
    void y;
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    if (state.shake > 0) {
      const s = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawSky(state);
    drawHills(state);
    drawGround(state);
    for (const ob of state.obstacles) drawObstacle(ob, state);
    drawPickups(state);
    drawFarmer(state);
    drawTurkey(state, screen);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_WIN) drawWin(state, best);
  }

  return { draw, resize };
}
