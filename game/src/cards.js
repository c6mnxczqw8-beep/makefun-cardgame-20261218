// Card definitions for Starfall Duel: four original suits, told apart by
// colour AND shape, and a small deck where every card combines with another.
// Ember beats Thorn, Thorn beats Tide, Tide beats Ember; Star is wild.

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a45', deep: '#8f2d12', glyph: '▲', beats: 'thorn' },
  tide:  { name: 'Tide',  color: '#39c2d7', deep: '#0d5a6e', glyph: '●', beats: 'ember' },
  thorn: { name: 'Thorn', color: '#7ed957', deep: '#2c6e1e', glyph: '◆', beats: 'tide' },
  star:  { name: 'Star',  color: '#ffd94d', deep: '#8a6410', glyph: '★', beats: null },
};

// kind: strike (damage), guard (shield), drain (damage + heal),
// surge (energy + draw), venom (poison over turns), mend (heal + shield)
export const CARD_TYPES = [
  { id: 'cinder-jab',    name: 'Cinder Jab',    suit: 'ember', cost: 1, kind: 'strike', value: 5,  text: 'Deal 5 damage.' },
  { id: 'flare-lance',   name: 'Flare Lance',   suit: 'ember', cost: 2, kind: 'strike', value: 8,  text: 'Deal 8 damage.' },
  { id: 'sunfall',       name: 'Sunfall',       suit: 'ember', cost: 3, kind: 'strike', value: 12, text: 'Deal 12 damage.' },
  { id: 'ember-aegis',   name: 'Ember Aegis',   suit: 'ember', cost: 1, kind: 'guard',  value: 6,  text: 'Gain 6 shield.' },
  { id: 'tide-spear',    name: 'Tide Spear',    suit: 'tide',  cost: 1, kind: 'strike', value: 5,  text: 'Deal 5 damage.' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  cost: 2, kind: 'drain',  value: 5,  text: 'Deal 5. Heal 4.' },
  { id: 'moonwell',      name: 'Moonwell',      suit: 'tide',  cost: 2, kind: 'mend',   value: 6,  text: 'Heal 6. Gain 4 shield.' },
  { id: 'riptide',       name: 'Riptide',       suit: 'tide',  cost: 1, kind: 'surge',  value: 1,  text: 'Gain 1 energy. Draw 1.' },
  { id: 'thorn-dart',    name: 'Thorn Dart',    suit: 'thorn', cost: 1, kind: 'venom',  value: 3,  text: 'Deal 3. Poison 2.' },
  { id: 'briar-wall',    name: 'Briar Wall',    suit: 'thorn', cost: 2, kind: 'guard',  value: 10, text: 'Gain 10 shield.' },
  { id: 'wildbloom',     name: 'Wildbloom',     suit: 'thorn', cost: 1, kind: 'mend',   value: 4,  text: 'Heal 4. Gain 3 shield.' },
  { id: 'vine-lash',     name: 'Vine Lash',     suit: 'thorn', cost: 2, kind: 'strike', value: 7,  text: 'Deal 7 damage.' },
  { id: 'star-shard',    name: 'Star Shard',    suit: 'star',  cost: 0, kind: 'strike', value: 3,  text: 'Deal 3 damage. Free.' },
  { id: 'nova-prayer',   name: 'Nova Prayer',   suit: 'star',  cost: 2, kind: 'surge',  value: 2,  text: 'Gain 2 energy. Draw 1.' },
  { id: 'comet-veil',    name: 'Comet Veil',    suit: 'star',  cost: 1, kind: 'guard',  value: 5,  text: 'Gain 5 shield. Draw 1.' },
  { id: 'eclipse',       name: 'Eclipse',       suit: 'star',  cost: 3, kind: 'drain',  value: 8,  text: 'Deal 8. Heal 5.' },
];

const COPIES = { 'star-shard': 3, 'cinder-jab': 3, 'tide-spear': 3, 'thorn-dart': 3 };

/** A fresh shuffled 34-card deck of card instances for one duelist. */
export function buildDeck(rng) {
  const deck = [];
  let serial = 0;
  for (const type of CARD_TYPES) {
    const copies = COPIES[type.id] || 2;
    for (let i = 0; i < copies; i += 1) deck.push({ ...type, uid: `${type.id}-${serial++}` });
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Deterministic RNG (mulberry32) so screenshot scenes are reproducible. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** +2 damage when the attacker's suit beats the last suit the defender played. */
export function suitBonus(attackerSuit, defenderLastSuit) {
  if (!defenderLastSuit) return 0;
  return SUITS[attackerSuit].beats === defenderLastSuit ? 2 : 0;
}
