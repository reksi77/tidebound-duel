# Tidebound Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/reksi77/tidebound-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/reksi77/tidebound-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete original card duel against Captain Vessa, built around one novel
mechanic: **a shared tide meter**. Every card drags the sea toward its owner.
Win a clash with the tide at your back for bonus damage, flip it across zero
for +3, chain same-suit wins into a streak, or match her power exactly for a
clash steal. Vessa telegraphs her committed card every turn, so each hand is
a readable counter-puzzle — four suits (● Shell, ■ Wave, ◆ Lantern, ▲ Anchor,
told apart by colour *and* shape), ink costs, a once-per-turn mulligan, and
30 life each. First to 0 sinks.

## Play

No build step, no dependencies, no network. Serve the `game/` folder and open it:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Controls: click a card or press **1–5** to select, **Enter** to play,
**D** to mulligan the selected card, **R** for a new duel, **M** to mute.
Sound is synthesized with WebAudio — there are no audio files.

## How a turn works

1. Vessa commits one card face-up (her *intent*), with a hint naming its counter.
2. You answer with one card you can afford (ink refills +2/turn, cap 6).
3. Effective power = printed power + 2 if your suit beats hers
   (Shell > Wave > Lantern > Anchor > Shell).
4. Winner deals `2 + power difference`, plus tide bonus, tide-flip bonus,
   and streak bonus. Exact ties steal 2 life and draw a card.
5. Both hands refill to five. The tide keeps swinging until someone hits 0.

## Layout

- `game/cards.js` — suits, names, deck building
- `game/state.js` — match state and the clash/tide rules (pure, testable)
- `game/ai.js` — Captain Vessa's intent choice and counter hints
- `game/render.js` — the table: hands, tide meter, clash zone, log, overlays
- `game/input.js` — keyboard controls
- `game/audio.js` — WebAudio blips · `game/fx.js` — confetti, floaters, shake
- `game/main.js` — game flow and deterministic `?shot=` screenshot states
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via the vendored `vendor/makefun-game.ts`

## Verify the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real browser renders of the seeded
`?shot=cover|title|win|loss` states listed in `shots.json`.

MIT licensed — see `LICENSE`.
