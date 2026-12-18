// fx.js — celebration and impact effects: win confetti, floating damage
// numbers, and a table shake on heavy hits. All DOM/CSS, no assets.

export function confetti(container, count = 90) {
  const colors = ['#ff7d9c', '#5db4ff', '#ffc857', '#3fe0c5', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${(i * 37) % 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${(i % 12) * 0.09}s`;
    piece.style.transform = `rotate(${(i * 53) % 360}deg)`;
    container.appendChild(piece);
  }
}

export function damageFloater(container, text, className) {
  const el = document.createElement('div');
  el.className = `floater ${className}`;
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

export function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}
