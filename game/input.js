// input.js — keyboard controls. Mouse lives on the cards themselves
// (render.js); this file owns 1-5 select, Enter/Space play, D mulligan,
// R restart, M mute.

export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '9') handlers.select(Number(ev.key) - 1);
    else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); handlers.playSelected(); }
    else if (ev.key === 'd' || ev.key === 'D') handlers.mulligan();
    else if (ev.key === 'r' || ev.key === 'R') handlers.restart();
    else if (ev.key === 'm' || ev.key === 'M') handlers.toggleMute();
    else if (ev.key === 'ArrowLeft') handlers.move(-1);
    else if (ev.key === 'ArrowRight') handlers.move(1);
  });
}
