[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/c6mnxczqw8-beep/makefun-cardgame-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/c6mnxczqw8-beep/makefun-cardgame-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Starfall Duel — a moonlit card duel

An original card game in plain static files (`game/index.html`, no build
step, no network, no libraries): duel the Nocturne Fox beneath the ninth
moon. Both duelists start at 30 ♥ with a 34-card deck of four original
suits — Ember ▲, Tide ●, Thorn ◆, Star ★ — told apart by shape and colour.

- **Energy & hands:** 3 energy a turn (growing to 5), draw up to 5 cards,
  play anything you can afford. Click a card or press 1–6; Space ends
  the turn. Shield halves at turn end, poison ticks and fades.
- **Combos:** two cards of one suit in a turn trigger Resonance (+2 to the
  second card and draw 1). Suit advantage (Ember › Thorn › Tide › Ember)
  deals +2 when your suit beats the last suit your rival played.
- **Readable rival:** the Fox's intent is bannered every round — heavy
  strike, mend, guard — so you can shield before the blow or race its
  heal. Its brain weighs finishing blows, shield thickness and Resonance.
- **Feel:** cards lift on hover, fly to the table and snap into place,
  damage numbers and particles burst, synthesized WebAudio sound effects
  (M mutes), title / victory / defeat screens, score and round counter.

Source is split by job: `game/src/cards.js` (suits and deck),
`rules.js` (duel rules and the Fox's decisions), `render.js` (all
drawing), `sound.js`, `shots.js` (seeded screenshot scenes) and
`main.js` (input and turn flow). `main.ts` hands `game/` and
`screenshots/` to the grader with the kit's `vendor/makefun-game.ts`.
Serve locally with `node serve.ts`.
