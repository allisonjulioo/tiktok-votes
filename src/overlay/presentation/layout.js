export const WIDTH = 1080;
const MIN_HEIGHT = 1920;
const BAND = 180;

export const PLACES = ['cima', 'baixo'];

export function computeLayout(viewportWidth, viewportHeight) {
  const height = BAND + 2 * Math.round((Math.max(MIN_HEIGHT, WIDTH * viewportHeight / viewportWidth) - BAND) / 2);
  const panelHeight = (height - BAND) / 2;
  return {
    height,
    panelHeight,
    scale: Math.min(viewportWidth / WIDTH, viewportHeight / height),
    panels: [
      { view: [0, panelHeight + BAND, WIDTH, panelHeight], rect: { x: 0, y: 0, width: WIDTH, height: panelHeight } },
      { view: [0, 0, WIDTH, panelHeight], rect: { x: 0, y: panelHeight + BAND, width: WIDTH, height: panelHeight } },
    ],
  };
}

export function watchLayout(screen, onChange) {
  const update = () => {
    const layout = computeLayout(innerWidth, innerHeight);
    screen.style.setProperty('--escala', layout.scale);
    screen.style.setProperty('--altura', `${layout.height}px`);
    screen.style.setProperty('--painel-altura', `${layout.panelHeight}px`);
    onChange(layout);
  };
  update();
  addEventListener('resize', update);
}
