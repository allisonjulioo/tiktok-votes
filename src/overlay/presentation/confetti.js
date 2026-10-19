import { WIDTH } from './layout.js';

const COLORS = ['#ffd400', '#ffffff', '#ff4d8d', '#2ee59d', '#3ec5ff', '#ff9f1c', '#b388ff'];
const MAX_PIECES = 1500;
const LIFETIME = 7;
const FADE = 1;

export function createConfetti(screen) {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetes';
  canvas.width = WIDTH;
  screen.append(canvas);
  const context = canvas.getContext('2d');
  let pieces = [];
  let rects = [];
  let last = 0;
  let running = false;

  function resize(layout) {
    canvas.height = layout.height;
    rects = layout.panels.map((panel) => panel.rect);
    pieces = [];
  }

  function burst(index, amount) {
    const rect = rects[index];
    const count = Math.min(amount, MAX_PIECES - pieces.length);
    for (let i = 0; i < count; i++) pieces.push(createPiece(rect, i % 2 === 0 ? 1 : -1));
    if (running || !pieces.length) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    pieces = pieces.filter((piece) => update(piece, dt));
    draw(context, canvas.height, pieces);
    if (pieces.length) requestAnimationFrame(frame);
    else running = false;
  }

  return { burst, resize };
}

function createPiece(rect, side) {
  const angle = rand(55, 80) * (Math.PI / 180);
  const speed = rand(1800, 3000);
  return {
    rect,
    x: side === 1 ? rect.x + rand(0, 40) : rect.x + rect.width - rand(0, 40),
    y: rect.y + rect.height,
    vx: side * Math.cos(angle) * speed,
    vy: -Math.sin(angle) * speed,
    fall: rand(150, 280),
    swayPhase: rand(0, Math.PI * 2),
    swaySpeed: rand(3, 6),
    rotation: rand(0, Math.PI * 2),
    spin: rand(-8, 8),
    flipSpeed: rand(6, 14),
    width: rand(14, 26),
    height: rand(8, 14),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    age: 0,
  };
}

function update(piece, dt) {
  piece.age += dt;
  const decay = Math.exp(-3 * dt);
  piece.vx *= decay;
  piece.vy *= decay;
  piece.x += (piece.vx + Math.sin(piece.age * piece.swaySpeed + piece.swayPhase) * 70) * dt;
  piece.y += (piece.vy + piece.fall) * dt;
  piece.rotation += piece.spin * dt;
  return piece.age < LIFETIME && piece.y < piece.rect.y + piece.rect.height + 30;
}

function draw(context, height, pieces) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, WIDTH, height);
  for (const rect of new Set(pieces.map((piece) => piece.rect))) {
    context.save();
    context.beginPath();
    context.rect(rect.x, rect.y, rect.width, rect.height);
    context.clip();
    for (const piece of pieces) {
      if (piece.rect !== rect) continue;
      const cos = Math.cos(piece.rotation);
      const sin = Math.sin(piece.rotation);
      const flip = Math.cos(piece.age * piece.flipSpeed);
      context.setTransform(cos, sin, -sin * flip, cos * flip, piece.x, piece.y);
      context.globalAlpha = Math.min(1, (LIFETIME - piece.age) / FADE);
      context.fillStyle = piece.color;
      context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
    }
    context.restore();
  }
}

function rand(a, b) {
  return a + Math.random() * (b - a);
}
