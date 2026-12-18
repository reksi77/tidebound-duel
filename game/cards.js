// cards.js — the four suits, card names, and deck building.
// Suits differ by colour AND shape so they read at thumbnail size:
//   Shell ● rose · Anchor ▲ teal · Lantern ◆ amber · Wave ■ blue
// Suit cycle: Shell crushes Wave, Wave drowns Lantern,
//             Lantern outshines Anchor, Anchor splits Shell.

export const SUITS = {
  shell:   { id: 'shell',   name: 'Shell',   glyph: '●', color: '#ff7d9c', dark: '#5c1f31', beats: 'wave' },
  wave:    { id: 'wave',    name: 'Wave',    glyph: '■', color: '#5db4ff', dark: '#173a5e', beats: 'lantern' },
  lantern: { id: 'lantern', name: 'Lantern', glyph: '◆', color: '#ffc857', dark: '#5e4310', beats: 'anchor' },
  anchor:  { id: 'anchor',  name: 'Anchor',  glyph: '▲', color: '#3fe0c5', dark: '#0f4a40', beats: 'shell' },
};
export const SUIT_IDS = Object.keys(SUITS);

// One evocative name per suit per power band; flavour only, rules live in state.js.
const NAMES = {
  shell:   ['Pebble Shell', 'Ribbed Shell', 'Spiral Shell', 'Pearl Shell', 'Reef Crown'],
  wave:    ['Ripple', 'Swell', 'Breaker', 'Undertow', 'The Ninth Wave'],
  lantern: ['Ember Wick', 'Harbour Glow', 'Storm Lantern', 'Signal Flare', 'Dawn Beacon'],
  anchor:  ['Drift Anchor', 'Iron Hook', 'Harbour Anchor', 'Deep Anchor', 'The Last Anchor'],
};

export function suitBonus(attackerSuit, defenderSuit) {
  return SUITS[attackerSuit].beats === defenderSuit ? 2 : 0;
}

export function makeCard(suit, power, tidePush, id) {
  const band = Math.min(4, Math.floor((power - 1) / 2));
  return {
    id, suit, power, tidePush,
    cost: power <= 3 ? 0 : power <= 6 ? 1 : power <= 8 ? 2 : 3,
    name: NAMES[suit][band],
  };
}

// 40-card deck: each suit holds powers 1..9 plus a second mid card.
// Tide push grows with power — strong cards drag the sea with them.
export function buildDeck(rng) {
  const deck = [];
  let id = 0;
  for (const suit of SUIT_IDS) {
    for (let power = 1; power <= 9; power++) {
      deck.push(makeCard(suit, power, Math.ceil(power / 3), id++));
    }
    deck.push(makeCard(suit, 5, 2, id++));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function tideArrows(card, towardPlayer) {
  const arrow = towardPlayer ? '◀' : '▶';
  return arrow.repeat(card.tidePush);
}
