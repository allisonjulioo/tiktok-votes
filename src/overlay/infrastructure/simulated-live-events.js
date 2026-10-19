export function simulateLiveEvents(onEvent, { gifts }) {
  const viewers = Array.from({ length: 12 }, (_, k) => `Espectador ${k + 1}`);
  const names = [...gifts, 'Doughnut'];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  setInterval(() => {
    const viewer = pick(viewers);
    onEvent({ type: 'gift', user: viewer, nickname: viewer, name: pick(names), count: 1 + Math.floor(Math.random() ** 3 * 10) });
  }, 700);
}
