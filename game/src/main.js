// Starfall Duel entry point: canvas scaling, mouse + keyboard input,
// turn flow with animated card plays, particles and floating numbers.

import { makeDuel, playCard, endTurn, foeChoose } from './rules.js';
import { seededRng } from './cards.js';
import { render, hit, W, H } from './render.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let state = shot ? stageShot(shot, seed) : makeDuel(Math.random);
const view = {
  time: 0, hover: -1, played: null, floaters: [], particles: [],
  shake: 0, hurtPlayer: 0, hurtFoe: 0, banner: '', muted: false,
};
let busyUntil = 0;
let foeTimer = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
}

function inside(point, box) {
  return box && point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

function burst(x, y, color, count = 22) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 220;
    view.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      r: 2 + Math.random() * 4, t: 0, life: 0.55 + Math.random() * 0.5, color,
    });
  }
}

function floater(text, x, y, color, size) {
  view.floaters.push({ text, x, y, color, size, t: 0 });
}

const ANCHOR = { player: { x: 150, y: 500 }, foe: { x: 640, y: 250 } };

function applyEvents(events, side) {
  if (!events) return;
  for (const e of events) {
    if (e.type === 'play') {
      view.played = { card: e.card, side, t: 0, resonance: e.resonance };
      sfx.play();
      if (e.resonance) sfx.resonance();
    } else if (e.type === 'damage') {
      const targetSide = e.target === state.player.name ? 'player' : 'foe';
      const at = ANCHOR[targetSide];
      if (e.through > 0) {
        floater(`-${e.through} ♥`, at.x, at.y - 80, '#ff5d73', e.through >= 8 ? 46 : 34);
        burst(at.x, at.y, '#ff7a45', e.through >= 8 ? 34 : 20);
        view.shake = Math.min(1, e.through / 10);
        if (targetSide === 'player') view.hurtPlayer = 1; else view.hurtFoe = 1;
        sfx.hit(e.through >= 8);
      } else {
        floater('BLOCKED', at.x, at.y - 80, '#9fc2ff', 26);
        sfx.shield();
      }
      if (e.blocked > 0 && e.through > 0) floater(`🛡-${e.blocked}`, at.x + 70, at.y - 46, '#9fc2ff', 22);
    } else if (e.type === 'shield') {
      const at = ANCHOR[e.target === state.player.name ? 'player' : 'foe'];
      floater(`+${e.amount} 🛡`, at.x, at.y - 80, '#9fc2ff', 30);
      burst(at.x, at.y, '#39c2d7', 16);
      sfx.shield();
    } else if (e.type === 'heal' && e.amount > 0) {
      const at = ANCHOR[e.target === state.player.name ? 'player' : 'foe'];
      floater(`+${e.amount} ♥`, at.x, at.y - 110, '#7ed957', 30);
      burst(at.x, at.y - 20, '#7ed957', 16);
      sfx.heal();
    } else if (e.type === 'poison') {
      floater(`☠ poison ${e.amount}`, ANCHOR.foe.x, ANCHOR.foe.y - 120, '#a8e063', 26);
      sfx.poison();
    } else if (e.type === 'advantage') {
      view.banner = 'Suit advantage +2!';
    } else if (e.type === 'resonance') {
      view.banner = '✦ Resonance — bonus + draw! ✦';
    } else if (e.type === 'surge') {
      floater(`+${e.amount} energy`, ANCHOR.player.x + 70, 540, '#ffd94d', 24);
      sfx.draw();
    } else if (e.type === 'poison-tick') {
      view.banner = `☠ Poison bites ${e.target} for ${e.amount}`;
      sfx.poison();
    }
  }
  status.textContent = state.log[state.log.length - 1] || '';
  if (state.phase === 'over') {
    if (state.winner === 'player') sfx.win(); else sfx.lose();
  }
}

function tryPlay(index) {
  if (state.phase !== 'play' || view.played) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    floater('Not enough energy', 640, 560, '#ffb84d', 24);
    return;
  }
  view.banner = '';
  applyEvents(playCard(state, 'player', index), 'player');
  busyUntil = performance.now() + 650;
}

function finishPlayerTurn() {
  if (state.phase !== 'play' || view.played) return;
  view.banner = '';
  state.phase = 'foe';
  sfx.turn();
  applyEvents(endTurn(state, 'player'), 'foe');
  foeTimer = performance.now() + 750;
}

function foeStep(now) {
  if (state.phase !== 'foe' || now < foeTimer || view.played) return;
  if (state.winner) return;
  const index = foeChoose(state);
  if (index < 0) {
    applyEvents(endTurn(state, 'foe'), 'player');
    if (state.phase !== 'over') {
      state.phase = 'play';
      view.banner = `Round ${state.round} — your move`;
      sfx.draw();
    }
    return;
  }
  applyEvents(playCard(state, 'foe', index), 'foe');
  foeTimer = now + 950;
}

function startDuel() {
  state = makeDuel(shot ? seededRng(seed) : Math.random);
  state.phase = 'play';
  view.played = null;
  view.floaters = [];
  view.particles = [];
  view.banner = 'Your move — counter the Fox’s intent!';
  sfx.click();
  sfx.draw();
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event);
  view.hover = -1;
  // topmost (last drawn) card wins
  for (let i = hit.hand.length - 1; i >= 0; i -= 1) {
    if (inside(p, hit.hand[i])) { view.hover = hit.hand[i].index; break; }
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  if (inside(p, hit.mute)) {
    view.muted = !view.muted;
    setMuted(view.muted);
    return;
  }
  if (state.phase === 'title' || state.phase === 'over') {
    if (inside(p, hit.primary)) startDuel();
    return;
  }
  if (inside(p, hit.endTurn)) { finishPlayerTurn(); return; }
  for (let i = hit.hand.length - 1; i >= 0; i -= 1) {
    if (inside(p, hit.hand[i])) { tryPlay(hit.hand[i].index); return; }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { view.muted = !isMuted(); setMuted(view.muted); return; }
  if (state.phase === 'title' || state.phase === 'over') {
    if (key === 'enter' || key === 'r' || key === ' ') { event.preventDefault(); startDuel(); }
    return;
  }
  if (key >= '1' && key <= '6') tryPlay(Number(key) - 1);
  else if (key === ' ' || key === 'e' || key === 'enter') { event.preventDefault(); finishPlayerTurn(); }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time += dt;
  if (view.played) {
    view.played.t += dt / 0.55;
    if (view.played.t >= 1.45) view.played = null;
  }
  view.shake = Math.max(0, view.shake - dt * 2.4);
  view.hurtPlayer = Math.max(0, view.hurtPlayer - dt * 2);
  view.hurtFoe = Math.max(0, view.hurtFoe - dt * 2);
  for (const f of view.floaters) f.t += dt / 1.15;
  view.floaters = view.floaters.filter((f) => f.t < 1);
  for (const p of view.particles) {
    p.t += dt / p.life;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
  view.particles = view.particles.filter((p) => p.t < 1);
  if (!shot) foeStep(now);

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  render(ctx, state, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
