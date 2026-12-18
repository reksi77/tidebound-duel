// render.js — draws the whole table from state: rival hand + telegraphed
// intent, the tide meter, clash zone, your hand, life/ink/streak/log, and
// the title / win / loss overlays. Cards are DOM so values stay crisp.

import { SUITS, tideArrows } from './cards.js';
import { MAX_LIFE, MAX_TIDE } from './state.js';
import { intentHint } from './ai.js';

const $ = (id) => document.getElementById(id);

function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card' + (opts.small ? ' small' : '') + (opts.selected ? ' selected' : '') +
    (opts.dim ? ' dim' : '') + (opts.intent ? ' intent' : '');
  el.style.setProperty('--suit', suit.color);
  el.style.setProperty('--suit-dark', suit.dark);
  el.innerHTML =
    `<div class="card-top"><span class="power">${card.power}</span>` +
    `<span class="glyph">${suit.glyph}</span>` +
    `<span class="cost" title="ink cost">${'●'.repeat(card.cost) || 'free'}</span></div>` +
    `<div class="card-art">${suit.glyph}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-meta">${suit.name} · tide ${tideArrows(card, opts.towardPlayer)}</div>`;
  if (opts.onClick) el.addEventListener('click', opts.onClick);
  if (opts.onHover) el.addEventListener('mouseenter', opts.onHover);
  return el;
}

function backEl() {
  const el = document.createElement('div');
  el.className = 'card small back';
  el.innerHTML = '<div class="back-wave">≈≈≈</div>';
  return el;
}

function lifeBar(el, life) {
  el.style.width = `${Math.max(0, (life / MAX_LIFE) * 100)}%`;
}

export function render(state, handlers) {
  $('rival-life').textContent = state.rivalLife;
  $('player-life').textContent = state.playerLife;
  lifeBar($('rival-life-bar'), state.rivalLife);
  lifeBar($('player-life-bar'), state.playerLife);
  $('turn').textContent = `Turn ${state.turn}`;
  $('score').textContent = `Score ${state.score}`;
  $('ink').textContent = `Ink ${'●'.repeat(state.ink)}${'○'.repeat(Math.max(0, 6 - state.ink))}`;
  $('deck-count').textContent = `Deck ${state.deck.length} · Discard ${state.discard.length}`;

  // Rival hand: backs, with her committed intent face-up and labelled.
  const rival = $('rival-hand');
  rival.innerHTML = '';
  state.rivalHand.forEach((card) => {
    rival.appendChild(card === state.intent
      ? cardEl(card, { small: true, intent: true, towardPlayer: false })
      : backEl());
  });
  $('intent-hint').textContent = state.over ? '' : intentHint(state);

  // Tide meter: marker sweeps -5..+5, your sea (+tide) on the LEFT.
  const pct = ((MAX_TIDE - state.tide) / (MAX_TIDE * 2)) * 100;
  $('tide-marker').style.left = `${pct}%`;
  $('tide-label').textContent =
    state.tide > 0 ? `TIDE +${state.tide} — your sea, bonus damage` :
    state.tide < 0 ? `TIDE ${state.tide} — Vessa's sea, beware` : 'TIDE 0 — calm sea';

  // Clash zone shows the last resolved pair.
  const clash = $('clash');
  clash.innerHTML = '';
  if (state.lastClash) {
    const r = state.lastClash;
    const left = cardEl(r.playerCard, { small: true, towardPlayer: true });
    const mid = document.createElement('div');
    mid.className = 'clash-mid';
    mid.innerHTML = `<div class="clash-score">${r.pEff} : ${r.rEff}</div>` +
      `<div class="clash-note">${r.winner === 'clash' ? 'CLASH STEAL +2' :
        r.winner === 'player' ? `Vessa −${r.damage} life` : `You −${r.damage} life`}</div>` +
      (r.notes.length ? `<div class="clash-notes">${r.notes.join(' · ')}</div>` : '');
    const right = cardEl(r.rivalCard, { small: true, towardPlayer: false });
    left.classList.add('clash-left'); right.classList.add('clash-right');
    clash.append(left, mid, right);
  } else {
    clash.innerHTML = '<div class="clash-empty">Pick a card to answer her intent —<br>win the clash, drag the tide, sink her to 0.</div>';
  }

  // Your hand: big, readable, cost-dimmed when unaffordable.
  const hand = $('player-hand');
  hand.innerHTML = '';
  state.playerHand.forEach((card, i) => {
    const el = cardEl(card, {
      selected: i === state.selected,
      dim: card.cost > state.ink,
      towardPlayer: true,
      onClick: () => handlers.play(i),
      onHover: () => handlers.select(i),
    });
    el.style.animationDelay = `${i * 0.07}s`;
    const key = document.createElement('div');
    key.className = 'key-hint';
    key.textContent = i + 1;
    el.appendChild(key);
    hand.appendChild(el);
  });

  $('streak').textContent = state.streak >= 2
    ? `${SUITS[state.streakSuit].glyph} ${SUITS[state.streakSuit].name} streak ×${state.streak} — keep it alive!`
    : 'Win twice with one suit to start a streak (+1 damage per link).';
  $('log').innerHTML = state.log.map((line) => `<div>${line}</div>`).join('');
  $('play-btn').disabled = !!state.over ||
    !state.playerHand[state.selected] || state.playerHand[state.selected].cost > state.ink;
  $('mulligan-btn').disabled = !!state.over || state.mulliganUsed;
}
