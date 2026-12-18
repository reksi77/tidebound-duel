// main.js — game flow: title → duel → win/loss, wiring state, AI, render,
// input, audio and fx together. Also owns the deterministic ?shot= states
// used for screenshots (seeded, no randomness beyond the fixed seed).

import { newMatch, resolveClash, endTurn, drawCard } from './state.js';
import { chooseIntent } from './ai.js';
import { render } from './render.js';
import { attachKeyboard } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { confetti, damageFloater, shake } from './fx.js';
import { makeCard } from './cards.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = newMatch(Number(params.get('seed') || 7));
let started = false;

const overlay = document.getElementById('overlay');
const table = document.getElementById('table');

function showOverlay(html) {
  overlay.innerHTML = `<div class="overlay-card">${html}</div>`;
  overlay.classList.remove('hidden');
}
function hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }

function titleScreen() {
  showOverlay(`
    <h1>TIDEBOUND<br>DUEL</h1>
    <h2>Drag the sea. Sink Captain Vessa.</h2>
    <div class="suit-legend">
      <span style="color:#ff7d9c">● Shell</span><span>beats</span>
      <span style="color:#5db4ff">■ Wave</span><span>beats</span>
      <span style="color:#ffc857">◆ Lantern</span><span>beats</span>
      <span style="color:#3fe0c5">▲ Anchor</span><span>beats</span>
      <span style="color:#ff7d9c">● Shell</span>
    </div>
    <p>Vessa telegraphs her card every turn. Answer it: higher power wins,
    the right suit adds +2, and <b>every card drags the shared tide</b> —
    win with the sea at your back for bonus damage, flip it across zero for +3.</p>
    <p>Equal strength is a <b>CLASH</b>: steal 2 life and draw. First to 0 life sinks.
    Keys 1–5 select · Enter plays · D mulligans · R restarts.</p>
    <button id="start-btn">⚓ Begin the duel</button>`);
  document.getElementById('start-btn').addEventListener('click', start);
}

function endScreen() {
  const won = state.over === 'win';
  showOverlay(won ? `
    <h1>🏆 VESSA SINKS!</h1>
    <h2>The tide was yours all along, Tidecaller.</h2>
    <p class="big-score">Final score ${state.score}</p>
    <p>You finished on ${state.playerLife} life in ${state.turn} turns,
    tide at ${state.tide > 0 ? '+' : ''}${state.tide}.</p>
    <button id="again-btn">⟲ Duel again (R)</button>` : `
    <h1>🌊 YOU SINK</h1>
    <h2>Captain Vessa keeps the harbour — this time.</h2>
    <p class="big-score">Final score ${state.score}</p>
    <p>She still holds ${state.rivalLife} life after ${state.turn} turns.
    Counter her intent suit, and never let the tide sit on her side.</p>
    <button id="again-btn">⟲ Duel again (R)</button>`);
  if (won) confetti(overlay);
  document.getElementById('again-btn').addEventListener('click', restart);
}

function draw() { render(state, handlers); }

function start() {
  started = true;
  hideOverlay();
  chooseIntent(state);
  draw();
  sfx.play();
}

function restart() {
  state = newMatch(Math.floor(Math.random() * 1e9));
  started = true;
  hideOverlay();
  chooseIntent(state);
  draw();
}

function playCard(index) {
  if (!started || state.over) return;
  const card = state.playerHand[index];
  if (!card || card.cost > state.ink) { sfx.hurt(); return; }
  state.ink -= card.cost;
  state.playerHand.splice(index, 1);
  state.discard.push(card);
  const rivalCard = state.intent;
  state.rivalInk = Math.max(0, state.rivalInk - rivalCard.cost);
  state.rivalHand = state.rivalHand.filter((c) => c !== rivalCard);
  state.discard.push(rivalCard);

  const report = resolveClash(state, card, rivalCard);
  if (report.winner === 'player') { sfx.play(); damageFloater(table, `−${report.damage}`, 'good'); }
  else if (report.winner === 'rival') { sfx.hurt(); damageFloater(table, `−${report.damage}`, 'bad'); if (report.damage >= 7) shake(table); }
  else { sfx.clash(); damageFloater(table, 'CLASH +2', 'good'); }

  if (state.over) { draw(); setTimeout(endScreen, 650); if (state.over === 'win') sfx.win(); else sfx.lose(); return; }
  endTurn(state);
  chooseIntent(state);
  draw();
}

const handlers = {
  select(i) {
    if (i >= 0 && i < state.playerHand.length && i !== state.selected) {
      state.selected = i; sfx.select(); draw();
    }
  },
  move(d) { handlers.select(Math.max(0, Math.min(state.playerHand.length - 1, state.selected + d))); },
  play: playCard,
  playSelected() { if (!started) start(); else if (state.over) restart(); else playCard(state.selected); },
  mulligan() {
    if (!started || state.over || state.mulliganUsed) return;
    const card = state.playerHand[state.selected];
    if (!card) return;
    state.playerHand.splice(state.selected, 1);
    state.discard.push(card);
    drawCard(state, state.playerHand);
    state.mulliganUsed = true;
    state.log.unshift(`Turn ${state.turn}: mulliganed ${card.name}, drew fresh.`);
    sfx.draw(); draw();
  },
  restart,
  toggleMute() {
    setMuted(!isMuted());
    document.getElementById('mute-btn').textContent = isMuted() ? '♪ Sound off (M)' : '♪ Sound on (M)';
  },
};

document.getElementById('play-btn').addEventListener('click', handlers.playSelected);
document.getElementById('mulligan-btn').addEventListener('click', handlers.mulligan);
document.getElementById('restart-btn').addEventListener('click', restart);
document.getElementById('mute-btn').addEventListener('click', handlers.toggleMute);
attachKeyboard(handlers);

// --- deterministic screenshot states -------------------------------------
function shotState(kind) {
  state = newMatch(42);
  started = true;
  state.turn = 7;
  state.playerLife = 22; state.rivalLife = 17;
  state.ink = 4; state.rivalInk = 3;
  state.tide = 3;
  state.streakSuit = 'lantern'; state.streak = 2;
  state.score = 340;
  state.playerHand = [
    makeCard('shell', 8, 3, 101), makeCard('lantern', 7, 3, 102),
    makeCard('wave', 5, 2, 103), makeCard('anchor', 9, 3, 104),
    makeCard('lantern', 4, 2, 105),
  ];
  state.rivalHand = [
    makeCard('wave', 6, 2, 201), makeCard('shell', 4, 2, 202),
    makeCard('anchor', 7, 3, 203), makeCard('lantern', 3, 1, 204),
    makeCard('wave', 8, 3, 205),
  ];
  state.intent = state.rivalHand[0]; // Wave 6 — Lantern answers it
  state.selected = 1;
  state.lastClash = {
    playerCard: makeCard('lantern', 6, 2, 301), rivalCard: makeCard('anchor', 5, 2, 302),
    pEff: 8, rEff: 5, winner: 'player', damage: 8,
    notes: ['Tide at your back +2', 'Lantern streak ×2 +1'],
  };
  state.log = [
    'Turn 6: Storm Lantern 8 vs Harbour Anchor 5 — Vessa takes 8. Tide at your back +2 · Lantern streak ×2 +1',
    'Turn 5: Breaker 5 vs Ember Wick 5 — clash steal!',
    'Turn 4: Iron Hook 7 vs Spiral Shell 6 — you take 3.',
    'Turn 3: Pearl Shell 8 vs Swell 6 — Vessa takes 6. TIDE-FLIP +3',
  ];
  if (kind === 'win') {
    state.rivalLife = 0; state.over = 'win'; state.score = 890; state.playerLife = 19;
    draw(); endScreen();
  } else if (kind === 'loss') {
    state.playerLife = 0; state.over = 'loss'; state.score = 410; state.rivalLife = 9;
    draw(); endScreen();
  } else if (kind === 'title') {
    draw(); titleScreen();
  } else {
    draw(); // cover: mid-match table, everything visible
  }
}

if (shot) shotState(shot);
else { chooseIntent(state); draw(); titleScreen(); }
