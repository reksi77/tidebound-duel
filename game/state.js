// state.js — match state and the clash rules. Pure logic, no DOM:
// the same functions drive live play, the AI's lookahead, and headless tests.
//
// THE TIDE: one shared meter, -5 (rival's sea) .. +5 (your sea).
// Every card drags the tide toward its owner. Winning a clash while the
// tide is on your side adds bonus damage; flipping the tide across zero
// in one clash pays a +3 Tide-Flip bonus. Exact effective-power ties are
// a CLASH: you steal 2 life and draw. Same-suit wins build a streak that
// adds +1 damage per link.

import { buildDeck, suitBonus, SUITS } from './cards.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MAX_LIFE = 30;
export const MAX_TIDE = 5;

export function newMatch(seed = 7) {
  const rng = mulberry32(seed);
  const deck = buildDeck(rng);
  const state = {
    rng, deck, discard: [],
    playerHand: [], rivalHand: [],
    playerLife: MAX_LIFE, rivalLife: MAX_LIFE,
    ink: 3, rivalInk: 3,
    tide: 0, turn: 1,
    streakSuit: null, streak: 0,
    selected: 0, mulliganUsed: false,
    intent: null, lastClash: null,
    log: ['The sea is calm. Captain Vessa shows her intent — counter it.'],
    over: null, // 'win' | 'loss'
    score: 0,
  };
  for (let i = 0; i < 5; i++) { drawCard(state, state.playerHand); drawCard(state, state.rivalHand); }
  return state;
}

export function drawCard(state, hand) {
  if (state.deck.length === 0) {
    state.deck = state.discard.splice(0);
    for (let i = state.deck.length - 1; i > 0; i--) {
      const j = Math.floor(state.rng() * (i + 1));
      [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]];
    }
    if (state.deck.length === 0) return null;
  }
  const card = state.deck.pop();
  hand.push(card);
  return card;
}

export function effectivePower(card, foeCard) {
  return card.power + suitBonus(card.suit, foeCard.suit);
}

// Resolve one played pair. Mutates state, returns a report for render/fx.
export function resolveClash(state, playerCard, rivalCard) {
  const pEff = effectivePower(playerCard, rivalCard);
  const rEff = effectivePower(rivalCard, playerCard);
  const tideBefore = state.tide;
  state.tide = Math.max(-MAX_TIDE, Math.min(MAX_TIDE,
    state.tide + playerCard.tidePush - rivalCard.tidePush));
  const flipped = tideBefore !== 0 && state.tide !== 0 &&
    Math.sign(tideBefore) !== Math.sign(state.tide);

  const report = { playerCard, rivalCard, pEff, rEff, tideBefore, tideAfter: state.tide, flipped, damage: 0, winner: null, notes: [] };

  if (pEff === rEff) {
    report.winner = 'clash';
    state.rivalLife = Math.max(0, state.rivalLife - 2);
    state.playerLife = Math.min(MAX_LIFE, state.playerLife + 2);
    drawCard(state, state.playerHand);
    state.streak = 0; state.streakSuit = null;
    report.notes.push('CLASH! Equal strength — you steal 2 life and draw.');
    state.score += 25;
  } else if (pEff > rEff) {
    report.winner = 'player';
    let dmg = 2 + (pEff - rEff);
    if (state.tide > 0) { const b = Math.ceil(state.tide / 2); dmg += b; report.notes.push(`Tide at your back +${b}`); }
    if (flipped) { dmg += 3; report.notes.push('TIDE-FLIP +3'); }
    if (state.streakSuit === playerCard.suit) state.streak += 1;
    else { state.streakSuit = playerCard.suit; state.streak = 1; }
    if (state.streak >= 2) { dmg += state.streak - 1; report.notes.push(`${SUITS[playerCard.suit].name} streak ×${state.streak} +${state.streak - 1}`); }
    report.damage = dmg;
    state.rivalLife = Math.max(0, state.rivalLife - dmg);
    state.score += dmg * 10;
  } else {
    report.winner = 'rival';
    let dmg = 2 + (rEff - pEff);
    if (state.tide < 0) { const b = Math.ceil(-state.tide / 2); dmg += b; report.notes.push(`Her tide +${b}`); }
    if (flipped) { dmg += 3; report.notes.push('TIDE-FLIP +3 against you'); }
    report.damage = dmg;
    state.playerLife = Math.max(0, state.playerLife - dmg);
    state.streak = 0; state.streakSuit = null;
  }

  state.lastClash = report;
  state.log.unshift(
    `Turn ${state.turn}: ${playerCard.name} ${pEff} vs ${rivalCard.name} ${rEff}` +
    (report.winner === 'clash' ? ' — clash steal!' :
     report.winner === 'player' ? ` — Vessa takes ${report.damage}.` : ` — you take ${report.damage}.`) +
    (report.notes.length ? ' ' + report.notes.join(' · ') : ''));
  state.log = state.log.slice(0, 6);

  if (state.rivalLife <= 0) { state.over = 'win'; state.score += state.playerLife * 15; }
  if (state.playerLife <= 0) state.over = 'loss';
  return report;
}

export function endTurn(state) {
  state.turn += 1;
  state.ink = Math.min(6, state.ink + 2);
  state.rivalInk = Math.min(6, state.rivalInk + 2);
  state.mulliganUsed = false;
  while (state.playerHand.length < 5) if (!drawCard(state, state.playerHand)) break;
  while (state.rivalHand.length < 5) if (!drawCard(state, state.rivalHand)) break;
  state.selected = Math.min(state.selected, Math.max(0, state.playerHand.length - 1));
}
