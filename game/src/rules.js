// Duel rules and the opponent's brain. Pure state transitions: main.js
// animates the events this module returns, render.js only draws state.
//
// A turn: gain energy (3, +1 every third round, cap 5), poison ticks,
// draw up to 5, play any cards you can afford, end turn (shield halves).
// Combos: two cards of one suit in a turn = Resonance (+2 to the second
// card's effect and draw 1). Suit advantage: +2 damage when your suit
// beats the last suit your rival played (Ember>Thorn>Tide>Ember).

import { buildDeck, shuffle, suitBonus } from './cards.js';

export const MAX_HP = 30;
export const HAND_SIZE = 5;

export function makeDuelist(name, title, rng) {
  return {
    name, title,
    hp: MAX_HP, maxHp: MAX_HP, shield: 0, poison: 0,
    energy: 0, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
    lastSuit: null, suitsThisTurn: [],
  };
}

export function makeDuel(rng) {
  const state = {
    rng,
    player: makeDuelist('You', 'Starfall Adept', rng),
    foe: makeDuelist('Nocturne Fox', 'Keeper of the Ninth Moon', rng),
    round: 1,
    active: 'player',
    phase: 'title', // title | play | foe | over
    winner: null,
    score: 0,
    log: ['The moon rises. The Fox shuffles first.'],
    intent: null,
  };
  drawUpTo(state, state.player, HAND_SIZE);
  drawUpTo(state, state.foe, HAND_SIZE);
  state.player.energy = state.player.maxEnergy;
  state.intent = readIntent(state);
  return state;
}

export function drawUpTo(state, who, target) {
  const events = [];
  while (who.hand.length < target) {
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(who.discard.splice(0), state.rng);
      events.push({ type: 'reshuffle', who: who.name });
    }
    who.hand.push(who.deck.pop());
  }
  return events;
}

function dealDamage(state, target, amount, events, source) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  events.push({ type: 'damage', target: target.name, amount, blocked, through, source });
  if (target.hp <= 0) {
    state.phase = 'over';
    state.winner = target === state.player ? 'foe' : 'player';
    if (state.winner === 'player') state.score += 500 + state.player.hp * 20;
  }
  return through;
}

/** Play hand[index] for `side` ('player' | 'foe'); returns animation events. */
export function playCard(state, side, index) {
  const me = state[side];
  const rival = side === 'player' ? state.foe : state.player;
  const card = me.hand[index];
  if (!card || card.cost > me.energy || state.phase === 'over') return null;
  me.hand.splice(index, 1);
  me.energy -= card.cost;
  me.discard.push(card);

  const resonance = me.suitsThisTurn.includes(card.suit);
  me.suitsThisTurn.push(card.suit);
  const bonus = resonance ? 2 : 0;
  const events = [{ type: 'play', side, card, resonance }];

  const strike = (base) => {
    const adv = suitBonus(card.suit, rival.lastSuit);
    if (adv) events.push({ type: 'advantage', suit: card.suit });
    dealDamage(state, rival, base + bonus + adv, events, card.name);
    if (side === 'player') state.score += (base + bonus + adv) * 10;
  };

  switch (card.kind) {
    case 'strike': strike(card.value); break;
    case 'guard':
      me.shield += card.value + bonus;
      events.push({ type: 'shield', target: me.name, amount: card.value + bonus });
      if (card.id === 'comet-veil') drawUpTo(state, me, me.hand.length + 1);
      break;
    case 'drain': {
      strike(card.value);
      const heal = Math.min(card.id === 'eclipse' ? 5 : 4, me.maxHp - me.hp) + (resonance ? 1 : 0);
      me.hp += heal;
      events.push({ type: 'heal', target: me.name, amount: heal });
      break;
    }
    case 'mend': {
      const heal = Math.min(card.value + bonus, me.maxHp - me.hp);
      me.hp += heal;
      const shield = card.id === 'moonwell' ? 4 : 3;
      me.shield += shield;
      events.push({ type: 'heal', target: me.name, amount: heal });
      events.push({ type: 'shield', target: me.name, amount: shield });
      break;
    }
    case 'surge':
      me.energy += card.value + (resonance ? 1 : 0);
      drawUpTo(state, me, Math.min(HAND_SIZE + 1, me.hand.length + 1));
      events.push({ type: 'surge', target: me.name, amount: card.value });
      break;
    case 'venom':
      strike(card.value);
      rival.poison += 2 + (resonance ? 1 : 0);
      events.push({ type: 'poison', target: rival.name, amount: rival.poison });
      break;
    default: break;
  }
  if (resonance && state.phase !== 'over') {
    drawUpTo(state, me, Math.min(HAND_SIZE + 1, me.hand.length + 1));
    events.push({ type: 'resonance', suit: card.suit, who: me.name });
  }
  me.lastSuit = card.suit;
  state.log.push(`${me.name} played ${card.name}${resonance ? ' — Resonance!' : ''}`);
  if (state.log.length > 6) state.log.shift();
  return events;
}

/** End `side`'s turn and start the other's; returns events (poison etc.). */
export function endTurn(state, side) {
  const events = [];
  const me = state[side];
  me.shield = Math.floor(me.shield / 2);
  me.suitsThisTurn = [];
  const nextSide = side === 'player' ? 'foe' : 'player';
  const next = state[nextSide];
  if (nextSide === 'player') {
    state.round += 1;
    if (state.round % 3 === 1) {
      state.player.maxEnergy = Math.min(5, state.player.maxEnergy + 1);
      state.foe.maxEnergy = Math.min(5, state.foe.maxEnergy + 1);
    }
  }
  state.active = nextSide;
  next.energy = next.maxEnergy;
  if (next.poison > 0) {
    const tick = next.poison;
    next.poison = Math.max(0, next.poison - 1);
    events.push({ type: 'poison-tick', target: next.name, amount: tick });
    dealDamage(state, next, tick, events, 'Poison');
  }
  drawUpTo(state, next, HAND_SIZE);
  if (nextSide === 'player') state.intent = readIntent(state);
  return events;
}

/**
 * The Fox's readable intent: what it plans next, shown to the player so
 * they can counter (guard before a heavy strike, race a mend, ...).
 */
export function readIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.filter((c) => c.cost <= foe.maxEnergy);
  const strikes = affordable.filter((c) => ['strike', 'drain', 'venom'].includes(c.kind));
  const best = strikes.sort((a, b) => b.value - a.value)[0];
  if (foe.hp <= 10 && affordable.some((c) => c.kind === 'mend' || c.kind === 'drain')) {
    return { kind: 'mend', label: 'Intent: mend & strike', icon: '✚' };
  }
  if (best && best.value >= 8) return { kind: 'heavy', label: `Intent: heavy strike ${best.value}+`, icon: '⚔' };
  if (best) return { kind: 'strike', label: `Intent: strike ~${best.value}`, icon: '⚔' };
  return { kind: 'guard', label: 'Intent: guard & gather', icon: '🛡' };
}

/** One greedy-but-readable Fox decision; returns a hand index or -1 to pass. */
export function foeChoose(state) {
  const foe = state.foe;
  const player = state.player;
  let bestIndex = -1;
  let bestScore = 0;
  foe.hand.forEach((card, index) => {
    if (card.cost > foe.energy) return;
    let score = 0;
    const resonance = foe.suitsThisTurn.includes(card.suit) ? 2 : 0;
    const adv = suitBonus(card.suit, player.lastSuit);
    switch (card.kind) {
      case 'strike': score = card.value + resonance + adv; break;
      case 'drain': score = card.value + adv + (foe.hp < 18 ? 4 : 1); break;
      case 'venom': score = card.value + 4; break;
      case 'guard': score = foe.shield < 6 ? card.value * 0.8 : 1; break;
      case 'mend': score = foe.hp < 16 ? 9 : 2; break;
      case 'surge': score = 5; break;
      default: score = 1;
    }
    // Finishing blow beats everything; never waste a huge card on a
    // thick shield when a cheap probe exists.
    if ((card.kind === 'strike' || card.kind === 'drain') &&
        card.value + resonance + adv >= player.hp + player.shield) score += 100;
    if (card.value >= 8 && player.shield >= 8) score -= 4;
    score += state.rng() * 1.5; // a little fox-like unpredictability
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  });
  return bestIndex;
}
