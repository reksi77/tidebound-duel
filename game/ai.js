// ai.js — Captain Vessa, the rival. She commits to one card each turn and
// telegraphs it (the intent card is face-up), so every turn is a readable
// counter-puzzle rather than a coin flip. She values: winning the clash
// against your likely replies, dragging the tide to her side, and keeping
// ink for next turn. A seeded wobble keeps her from being perfectly solved.

import { effectivePower } from './state.js';
import { SUITS } from './cards.js';

export function chooseIntent(state) {
  const affordable = state.rivalHand.filter((c) => c.cost <= state.rivalInk);
  const pool = affordable.length ? affordable : state.rivalHand;
  let best = pool[0], bestScore = -Infinity;
  for (const card of pool) {
    let score = card.power * 1.6 + card.tidePush * 1.1 - card.cost * 0.7;
    // How does it fare against the replies you can actually afford?
    const replies = state.playerHand.filter((c) => c.cost <= state.ink);
    if (replies.length) {
      const beaten = replies.filter((r) => effectivePower(card, r) > effectivePower(r, card)).length;
      score += (beaten / replies.length) * 4;
      // Don't walk into a suit counter she can see coming.
      if (replies.some((r) => SUITS[r.suit].beats === card.suit && r.power >= card.power - 2)) score -= 2.5;
    }
    // When the tide is nearly hers, push it over; when losing, swing big.
    if (state.tide <= -3) score += card.tidePush * 0.8;
    if (state.rivalLife < state.playerLife - 8) score += card.power * 0.5;
    score += state.rng() * 2.2; // human wobble
    if (score > bestScore) { bestScore = score; best = card; }
  }
  state.intent = best;
  return best;
}

export function intentHint(state) {
  const c = state.intent;
  if (!c) return '';
  const counter = Object.values(SUITS).find((s) => s.beats === c.suit);
  return `Vessa commits ${SUITS[c.suit].glyph} ${SUITS[c.suit].name} ${c.power}. ` +
    `${counter.glyph} ${counter.name} beats it (+2), or match ${c.power} for a clash steal.`;
}
