// Screenshot scenes (?shot=title|table|win|loss&seed=N). Each stages a real
// duel through the actual rules — cards are played, damage lands — so the
// frame is the game itself, and the same seed gives the same frame.

import { makeDuel, playCard, endTurn, foeChoose } from './rules.js';
import { seededRng } from './cards.js';

function affordableIndex(state, side) {
  const who = state[side];
  let best = -1;
  who.hand.forEach((card, i) => {
    if (card.cost <= who.energy && (best === -1 || card.value > who.hand[best].value)) best = i;
  });
  return best;
}

function playOutTurn(state, side) {
  for (let guard = 0; guard < 8; guard += 1) {
    const index = side === 'foe' ? foeChoose(state) : affordableIndex(state, side);
    if (index < 0 || state.phase === 'over') break;
    playCard(state, side, index);
  }
}

export function stageShot(name, seed) {
  const state = makeDuel(seededRng(seed));
  if (name === 'title') {
    state.phase = 'title';
    return state;
  }
  state.phase = 'play';
  if (name === 'table') {
    // A few exchanges in: shields up, poison ticking, both hands full.
    playOutTurn(state, 'player');
    endTurn(state, 'player');
    state.phase = 'foe';
    playOutTurn(state, 'foe');
    endTurn(state, 'foe');
    state.phase = 'play';
    const index = affordableIndex(state, 'player');
    if (index >= 0) playCard(state, 'player', index);
    state.log.push('Your move — chain a suit for Resonance!');
    return state;
  }
  // win / loss: play whole duels until the wanted ending (seeded, bounded).
  for (let attempt = 0; attempt < 40 && state.phase !== 'over'; attempt += 1) {
    playOutTurn(state, 'player');
    if (state.phase === 'over') break;
    endTurn(state, 'player');
    state.phase = 'foe';
    playOutTurn(state, 'foe');
    if (state.phase === 'over') break;
    endTurn(state, 'foe');
    state.phase = 'play';
  }
  if (state.phase !== 'over' || (name === 'win') !== (state.winner === 'player')) {
    // Deterministic fallback: finish through the rules with a final blow.
    const loser = name === 'win' ? state.foe : state.player;
    loser.hp = 1;
    loser.shield = 0;
    state.phase = name === 'win' ? 'play' : 'foe';
    const side = name === 'win' ? 'player' : 'foe';
    const me = state[side];
    me.energy = 5;
    me.hand = [{ id: 'sunfall', name: 'Sunfall', suit: 'ember', cost: 3, kind: 'strike', value: 12, text: 'Deal 12 damage.', uid: 'shot-final' }];
    playCard(state, side, 0);
  }
  state.phase = 'over';
  return state;
}
