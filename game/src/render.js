// All drawing for Starfall Duel on a 1280x800 logical canvas: moonlit
// table, geometric fox rival, big readable cards (value, cost, suit shape
// + colour), life/shield/energy, intent banner, title / win / loss screens.

import { SUITS } from './cards.js';

export const W = 1280;
export const H = 800;
export const hit = { hand: [], endTurn: null, primary: null, mute: null };

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawSuitShape(ctx, suit, x, y, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.translate(x, y);
  ctx.beginPath();
  if (suit === 'ember') { // jagged flame, leaning tip
    ctx.moveTo(s * 0.25, -s);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.45, s * 0.75, -s * 0.35);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.05, s * 0.85, s * 0.25);
    ctx.quadraticCurveTo(s * 0.9, s * 0.85, 0, s);
    ctx.quadraticCurveTo(-s * 0.9, s * 0.85, -s * 0.8, s * 0.2);
    ctx.quadraticCurveTo(-s * 0.95, -s * 0.25, -s * 0.45, -s * 0.5);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.1, s * 0.25, -s);
  } else if (suit === 'tide') { // droplet
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.85, s * 0.15, s * 0.65, s, 0, s);
    ctx.bezierCurveTo(-s * 0.65, s, -s * 0.85, s * 0.15, 0, -s);
  } else if (suit === 'thorn') { // spiky thorn diamond
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.32, -s * 0.32);
    ctx.lineTo(s, 0);
    ctx.lineTo(s * 0.32, s * 0.32);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.32, s * 0.32);
    ctx.lineTo(-s, 0);
    ctx.lineTo(-s * 0.32, -s * 0.32);
    ctx.closePath();
  } else { // star
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141b3d');
  g.addColorStop(0.55, '#1d2450');
  g.addColorStop(1, '#0b1026');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // stars (fixed pseudo-random field, gentle twinkle)
  for (let i = 0; i < 130; i += 1) {
    const x = ((i * 379) % W) + Math.sin(i * 7.3) * 14;
    const y = ((i * 211) % 430) + 8;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.fillStyle = `rgba(255,244,200,${0.55 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 9 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // moon with halo
  const halo = ctx.createRadialGradient(1120, 105, 10, 1120, 105, 150);
  halo.addColorStop(0, 'rgba(255,238,180,0.5)');
  halo.addColorStop(1, 'rgba(255,238,180,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(950, 0, 330, 280);
  ctx.fillStyle = '#f7e8b0';
  ctx.beginPath(); ctx.arc(1120, 105, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141b3d';
  ctx.beginPath(); ctx.arc(1142, 92, 40, 0, Math.PI * 2); ctx.fill();
  // distant hills + table
  ctx.fillStyle = '#101736';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 440 + Math.sin(x * 0.011) * 34);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  const table = ctx.createRadialGradient(640, 520, 80, 640, 520, 620);
  table.addColorStop(0, '#2c5f5a');
  table.addColorStop(0.7, '#1e4547');
  table.addColorStop(1, '#123033');
  ctx.fillStyle = table;
  ctx.beginPath(); ctx.ellipse(640, 545, 600, 265, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, 545, 575, 245, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(640, 545, 430, 175, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawFox(ctx, x, y, s, time, hurt) {
  const bob = Math.sin(time * 1.6) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  if (hurt > 0) ctx.translate((Math.random() - 0.5) * 6 * hurt, 0);
  // ears
  ctx.fillStyle = '#e8763a';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 34, -38);
    ctx.lineTo(dir * 62, -96);
    ctx.lineTo(dir * 8, -66);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5b2a4a';
    ctx.beginPath();
    ctx.moveTo(dir * 36, -52);
    ctx.lineTo(dir * 52, -84);
    ctx.lineTo(dir * 18, -62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8763a';
  }
  // head
  ctx.beginPath(); ctx.ellipse(0, 0, 62, 54, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf3e3';
  ctx.beginPath(); ctx.ellipse(0, 26, 40, 30, 0, 0, Math.PI * 2); ctx.fill();
  // cheek tufts
  ctx.fillStyle = '#e8763a';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 58, 2); ctx.lineTo(dir * 82, 26); ctx.lineTo(dir * 50, 30);
    ctx.closePath(); ctx.fill();
  }
  // eyes (calm, half-lidded) + nose
  ctx.strokeStyle = '#2a1635';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dir * 26, -8, 10, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1635';
  ctx.beginPath(); ctx.ellipse(0, 24, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a1635';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 32, 9, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  // star hairpin
  drawSuitShape(ctx, 'star', 44, -52, 13, '#ffd94d');
  ctx.restore();
}

function drawAdept(ctx, x, y, s, time, hurt) {
  const bob = Math.sin(time * 1.6 + 2) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  if (hurt > 0) ctx.translate((Math.random() - 0.5) * 6 * hurt, 0);
  // cloak hood
  ctx.fillStyle = '#3d5a99';
  ctx.beginPath(); ctx.ellipse(0, 6, 58, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c9a4';
  ctx.beginPath(); ctx.ellipse(0, 2, 38, 40, 0, 0, Math.PI * 2); ctx.fill();
  // hair fringe
  ctx.fillStyle = '#4a2c5a';
  ctx.beginPath(); ctx.ellipse(0, -24, 38, 20, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-34, 8, 9, 30, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(34, 8, 9, 30, -0.15, 0, Math.PI * 2); ctx.fill();
  // eyes + smile + blush
  ctx.fillStyle = '#2a1635';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(dir * 15, 2, 4.5, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2a1635';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 14, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = 'rgba(255,130,150,0.55)';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(dir * 26, 14, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawSuitShape(ctx, 'star', -40, -44, 12, '#ffd94d');
  ctx.restore();
}

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.glow) {
    ctx.shadowColor = suit.color;
    ctx.shadowBlur = 26;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
  }
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#fffaf0');
  body.addColorStop(1, '#f3e6cf');
  ctx.fillStyle = body;
  rr(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = suit.deep;
  ctx.lineWidth = opts.glow ? 4 : 2.5;
  rr(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.stroke();
  // suit banner
  ctx.fillStyle = suit.color;
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h * 0.34, 10);
  ctx.fill();
  drawSuitShape(ctx, card.suit, 0, -h / 2 + h * 0.23, h * 0.115, '#ffffff');
  // cost gem (top-left) and big value (top-right)
  ctx.fillStyle = '#274b9f';
  ctx.beginPath(); ctx.arc(-w / 2 + 19, -h / 2 + 19, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-w / 2 + 19, -h / 2 + 19, 15, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(card.cost), -w / 2 + 19, -h / 2 + 20, 19, '#ffffff');
  const valueLabel = card.kind === 'guard' || card.kind === 'mend' ? `+${card.value}` : String(card.value);
  text(ctx, valueLabel, w / 2 - 24, -h / 2 + 21, 24, '#ffffff');
  // name + rules text
  text(ctx, card.name, 0, -h / 2 + h * 0.5, Math.min(19, w * 0.135), '#2a1635');
  text(ctx, suit.name.toUpperCase(), 0, -h / 2 + h * 0.5 + 20, 11, suit.deep, 'center', '800');
  const words = card.text.split(' ');
  let line = '';
  let ly = -h / 2 + h * 0.5 + 44;
  for (const word of words) {
    if ((line + word).length > 16) { text(ctx, line.trim(), 0, ly, 14.5, '#4a3a55', 'center', '600'); ly += 19; line = ''; }
    line += `${word} `;
  }
  if (line.trim()) text(ctx, line.trim(), 0, ly, 14.5, '#4a3a55', 'center', '600');
  if (opts.dim) {
    ctx.fillStyle = 'rgba(20,16,40,0.55)';
    rr(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.fill();
  }
  if (opts.keyLabel) {
    ctx.fillStyle = 'rgba(11,16,38,0.85)';
    rr(ctx, -13, h / 2 - 26, 26, 20, 6);
    ctx.fill();
    text(ctx, opts.keyLabel, 0, h / 2 - 15, 13, '#ffd94d');
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#4a2c7a');
  g.addColorStop(1, '#2a1a52');
  ctx.fillStyle = g;
  rr(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 8);
  ctx.stroke();
  drawSuitShape(ctx, 'star', 0, -6, h * 0.17, '#ffd94d');
  ctx.fillStyle = '#f7e8b0';
  ctx.beginPath(); ctx.arc(0, h * 0.24, h * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a52';
  ctx.beginPath(); ctx.arc(h * 0.045, h * 0.21, h * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLifeBar(ctx, x, y, w, who, alignRight) {
  const frac = Math.max(0, who.hp / who.maxHp);
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  rr(ctx, x - 12, y - 34, w + 24, 76, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.4)';
  ctx.lineWidth = 1.5;
  rr(ctx, x - 12, y - 34, w + 24, 76, 14);
  ctx.stroke();
  text(ctx, who.name, alignRight ? x + w : x, y - 16, 19, '#ffffff', alignRight ? 'right' : 'left');
  if (who.shield === 0 && who.poison === 0) {
    text(ctx, who.title, alignRight ? x + w : x, y + 30, 12.5, '#b9c4ee', alignRight ? 'right' : 'left', '600');
  }
  // hp bar
  ctx.fillStyle = '#3a1020';
  rr(ctx, x, y - 4, w, 17, 8);
  ctx.fill();
  const hpGrad = ctx.createLinearGradient(x, 0, x + w, 0);
  hpGrad.addColorStop(0, frac > 0.35 ? '#ff5d73' : '#ff3348');
  hpGrad.addColorStop(1, '#ff9e6b');
  ctx.fillStyle = hpGrad;
  if (frac > 0) { rr(ctx, x, y - 4, Math.max(17, w * frac), 17, 8); ctx.fill(); }
  text(ctx, `♥ ${who.hp} / ${who.maxHp}`, x + w / 2, y + 5, 14.5, '#ffffff');
  // shield / poison badges
  let bx = alignRight ? x + w - 58 : x;
  if (who.shield > 0) {
    ctx.fillStyle = '#274b9f';
    rr(ctx, bx, y + 17, 56, 20, 10); ctx.fill();
    text(ctx, `🛡 ${who.shield}`, bx + 28, y + 28, 13, '#dbe7ff');
    bx += alignRight ? -64 : 64;
  }
  if (who.poison > 0) {
    ctx.fillStyle = '#2c6e1e';
    rr(ctx, bx, y + 17, 56, 20, 10); ctx.fill();
    text(ctx, `☠ ${who.poison}`, bx + 28, y + 28, 13, '#dcffd2');
  }
}

function drawEnergy(ctx, x, y, who) {
  text(ctx, 'ENERGY', x, y - 20, 12, '#b9c4ee', 'center', '800');
  for (let i = 0; i < who.maxEnergy; i += 1) {
    const cx = x + (i - (who.maxEnergy - 1) / 2) * 34;
    const filled = i < who.energy;
    ctx.fillStyle = filled ? '#ffd94d' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(cx, y + 6, 13, 0, Math.PI * 2); ctx.fill();
    if (filled) drawSuitShape(ctx, 'star', cx, y + 6, 7, '#8a6410');
  }
}

function button(ctx, x, y, w, h, label, sub, enabled, hot) {
  ctx.save();
  if (hot && enabled) { ctx.shadowColor = 'rgba(255,217,77,0.8)'; ctx.shadowBlur = 22; }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, enabled ? '#ffb84d' : '#5a5f7a');
  g.addColorStop(1, enabled ? '#ff7a45' : '#3d415c');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), 23, '#ffffff');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 17, 13, 'rgba(255,255,255,0.9)', 'center', '600');
  ctx.restore();
  return { x, y, w, h };
}

export function render(ctx, state, view) {
  hit.hand = [];
  hit.endTurn = null;
  hit.primary = null;
  const { time } = view;
  ctx.save();
  if (view.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * view.shake, (Math.random() - 0.5) * 8 * view.shake);
  drawBackground(ctx, time);

  const foe = state.foe;
  const player = state.player;

  // foe hand (backs) across the top
  const foeN = foe.hand.length;
  for (let i = 0; i < foeN; i += 1) {
    const cx = 640 + (i - (foeN - 1) / 2) * 86;
    drawCardBack(ctx, cx, 86, 76, 108, (i - (foeN - 1) / 2) * 0.07);
  }
  drawFox(ctx, 640, 262, 1.05, time, view.hurtFoe);
  drawLifeBar(ctx, 70, 118, 300, foe, false);
  // intent banner
  if (state.phase === 'play' && state.intent) {
    ctx.fillStyle = 'rgba(90,20,40,0.85)';
    rr(ctx, 452, 168, 376, 36, 18);
    ctx.fill();
    ctx.strokeStyle = '#ff8fa3';
    ctx.lineWidth = 1.5;
    rr(ctx, 452, 168, 376, 36, 18);
    ctx.stroke();
    text(ctx, `${state.intent.icon}  ${state.intent.label}`, 640, 187, 17, '#ffe3e9');
  }
  // deck / discard counts
  text(ctx, `Fox deck ${foe.deck.length} · discard ${foe.discard.length}`, 1075, 150, 14, '#b9c4ee', 'center', '600');
  text(ctx, `Your deck ${player.deck.length} · discard ${player.discard.length}`, 1075, 640, 14, '#b9c4ee', 'center', '600');

  // round + score
  ctx.fillStyle = 'rgba(8,10,28,0.66)';
  rr(ctx, 58, 196, 196, 64, 14); ctx.fill();
  text(ctx, `ROUND ${state.round}`, 156, 216, 17, '#ffd94d');
  text(ctx, `SCORE ${state.score}`, 156, 242, 17, '#ffffff');

  // suit advantage reminder
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  rr(ctx, 1012, 196, 212, 92, 14); ctx.fill();
  text(ctx, 'SUIT ADVANTAGE +2', 1118, 214, 12.5, '#ffd94d', 'center', '800');
  drawSuitShape(ctx, 'ember', 1052, 240, 11, SUITS.ember.color);
  text(ctx, '›', 1078, 240, 20, '#ffffff');
  drawSuitShape(ctx, 'thorn', 1104, 240, 11, SUITS.thorn.color);
  text(ctx, '›', 1130, 240, 20, '#ffffff');
  drawSuitShape(ctx, 'tide', 1156, 240, 11, SUITS.tide.color);
  text(ctx, '›', 1182, 240, 20, '#ffffff');
  drawSuitShape(ctx, 'ember', 1204, 240, 11, SUITS.ember.color);
  text(ctx, '2 of a suit = Resonance', 1118, 268, 12.5, '#dbe7ff', 'center', '600');

  // moon emblem at the table's heart + each side's last-played suit marker
  ctx.save();
  ctx.globalAlpha = 0.16;
  drawSuitShape(ctx, 'star', 640, 462, 74, '#ffd94d');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,77,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(640, 462, 92, 0, Math.PI * 2); ctx.stroke();
  if (foe.lastSuit) {
    text(ctx, 'FOX LAST', 492, 420, 11, '#b9c4ee', 'center', '800');
    drawSuitShape(ctx, foe.lastSuit, 492, 450, 20, SUITS[foe.lastSuit].color);
  }
  if (player.lastSuit) {
    text(ctx, 'YOUR LAST', 788, 420, 11, '#b9c4ee', 'center', '800');
    drawSuitShape(ctx, player.lastSuit, 788, 450, 20, SUITS[player.lastSuit].color);
  }

  // played card in the middle
  if (view.played) {
    const p = view.played;
    const t = Math.min(1, p.t);
    const ease = 1 - Math.pow(1 - t, 3);
    const fromY = p.side === 'player' ? 660 : 110;
    const cy = fromY + (430 - fromY) * ease;
    const scale = 0.8 + 0.35 * ease;
    drawCard(ctx, 640, cy, 150 * scale, 210 * scale, p.card, { glow: true, angle: (1 - ease) * 0.4 * (p.side === 'player' ? -1 : 1) });
    if (p.resonance) text(ctx, '✦ RESONANCE ✦', 640, cy - 140 * scale, 24, '#ffd94d');
  }

  // log line
  const lastLog = state.log[state.log.length - 1] || '';
  text(ctx, view.banner || lastLog, 640, 372, 19, view.banner ? '#ffd94d' : 'rgba(230,238,255,0.92)');

  // player portrait + life + energy
  drawAdept(ctx, 150, 520, 0.92, time, view.hurtPlayer);
  drawLifeBar(ctx, 70, 622, 300, player, false);
  drawEnergy(ctx, 220, 548, player);

  // player hand, fanned
  const n = player.hand.length;
  const cardW = 148;
  const cardH = 208;
  const spread = Math.min(158, n > 1 ? 760 / (n - 1) : 158);
  for (let i = 0; i < n; i += 1) {
    const card = player.hand[i];
    const cx = 640 + (i - (n - 1) / 2) * spread;
    const lift = view.hover === i && state.phase === 'play' ? -34 : 0;
    const cy = 686 + lift + Math.abs(i - (n - 1) / 2) * 7;
    const angle = (i - (n - 1) / 2) * 0.045;
    const affordable = card.cost <= player.energy && state.phase === 'play';
    drawCard(ctx, cx, cy, cardW, cardH, card, {
      angle,
      glow: view.hover === i && affordable,
      dim: !affordable && state.phase === 'play',
      keyLabel: String(i + 1),
    });
    hit.hand.push({ x: cx - cardW / 2, y: cy - cardH / 2, w: cardW, h: cardH, index: i });
  }

  // end turn button
  const canEnd = state.phase === 'play' && !view.played;
  hit.endTurn = button(ctx, 1046, 676, 196, 72, state.phase === 'foe' ? 'FOX TURN…' : 'END TURN', 'Space / E', canEnd, canEnd);

  // particles + floating numbers
  for (const p of view.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, 1 - p.t);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t * f.t);
    text(ctx, f.text, f.x, f.y - f.t * 70, f.size || 34, f.color);
  }
  ctx.globalAlpha = 1;

  // mute hint
  hit.mute = { x: 1196, y: 18, w: 66, h: 34 };
  ctx.fillStyle = 'rgba(8,10,28,0.6)';
  rr(ctx, 1196, 18, 66, 34, 10); ctx.fill();
  text(ctx, view.muted ? '🔇 M' : '🔊 M', 1229, 36, 15, '#ffffff');

  if (state.phase === 'title') drawTitle(ctx, state, time);
  if (state.phase === 'over') drawOver(ctx, state, time);
  ctx.restore();
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(6,8,24,0.8)';
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, state, time) {
  overlay(ctx);
  drawFox(ctx, 905, 330, 1.5, time, 0);
  drawAdept(ctx, 375, 350, 1.3, time, 0);
  // fanned sample cards between them
  const sample = state.player.hand.slice(0, 3);
  sample.forEach((card, i) => {
    drawCard(ctx, 640 + (i - 1) * 120, 415 + Math.abs(i - 1) * 16, 132, 186, card, { angle: (i - 1) * 0.14, glow: i === 1 });
  });
  text(ctx, '✦ STARFALL DUEL ✦', 640, 128, 74, '#ffd94d');
  text(ctx, 'Outplay the Nocturne Fox beneath the ninth moon.', 640, 182, 24, '#e6eeff', 'center', '600');
  text(ctx, 'Play cards with energy · chain a suit for Resonance · counter the Fox’s intent.', 640, 216, 19, '#b9c4ee', 'center', '600');
  text(ctx, 'Click a card or press 1–5 · Space ends your turn · First to 0 ♥ loses', 640, 246, 17, '#8fa3d9', 'center', '600');
  hit.primary = button(ctx, 490, 580, 300, 78, '▶  BEGIN DUEL', 'Enter', true, true);
}

function drawOver(ctx, state, time) {
  overlay(ctx);
  const won = state.winner === 'player';
  if (won) {
    drawAdept(ctx, 640, 300, 1.6, time, 0);
    for (let i = 0; i < 40; i += 1) {
      const x = 300 + ((i * 173) % 680);
      const y = 120 + ((i * 97 + Math.floor(time * 60)) % 420);
      drawSuitShape(ctx, 'star', x, y, 6 + (i % 4) * 2, i % 2 ? '#ffd94d' : '#ff9e6b');
    }
    text(ctx, '★ VICTORY ★', 640, 478, 68, '#ffd94d');
    text(ctx, `The Fox bows. “Again, under another moon.”`, 640, 528, 23, '#e6eeff', 'center', '600');
  } else {
    drawFox(ctx, 640, 300, 1.6, time, 0);
    text(ctx, '☾ DEFEAT ☾', 640, 478, 68, '#ff8fa3');
    text(ctx, 'The Fox gathers your cards into the dark…', 640, 528, 23, '#e6eeff', 'center', '600');
  }
  text(ctx, `Rounds ${state.round}   ·   Your ♥ ${state.player.hp}   ·   Fox ♥ ${state.foe.hp}   ·   Score ${state.score}`, 640, 568, 21, '#b9c4ee');
  hit.primary = button(ctx, 490, 606, 300, 74, won ? '↻  DUEL AGAIN' : '↻  TRY AGAIN', 'Enter / R', true, true);
}
