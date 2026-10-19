import { VoteCounter } from './application/vote-counter.js';
import { Ballot } from './domain/ballot.js';
import { Tally } from './domain/tally.js';
import { loadConfig } from './infrastructure/config-source.js';
import { listenLiveEvents } from './infrastructure/live-event-socket.js';
import { simulateLiveEvents } from './infrastructure/simulated-live-events.js';
import { LocalTallyStorage, MemoryTallyStorage } from './infrastructure/tally-storage.js';
import { createConfetti } from './presentation/confetti.js';
import { onDoubleTap, toggleFullscreen } from './presentation/fullscreen.js';
import { PLACES, watchLayout } from './presentation/layout.js';
import { OverlayView } from './presentation/overlay-view.js';
import { createStage } from './presentation/stage.js';
import { VotesView } from './presentation/votes-view.js';

const STORAGE_KEY = 'urna-votos';

const params = new URLSearchParams(location.search);
const testing = params.has('teste');

async function main() {
  const config = await loadConfig('urna.json');
  const screen = document.querySelector('#tela');
  const panels = config.candidates.map((candidate, k) => ({ ...candidate, place: PLACES[k] }));

  const stage = createStage(screen);
  for (const panel of panels) stage.addPanel(panel);
  const overlay = new OverlayView(screen, panels);
  onDoubleTap(overlay.badges.at(-1), toggleFullscreen);
  const confetti = createConfetti(screen);
  watchLayout(screen, (layout) => {
    stage.resize(layout);
    confetti.resize(layout);
  });
  stage.start();
  const view = new VotesView({ panels, overlay, stage, confetti });

  const storage = testing ? new MemoryTallyStorage() : new LocalTallyStorage(STORAGE_KEY);
  const numbers = panels.map((panel) => panel.number);
  const tally = new Tally(numbers, params.has('zerar') ? null : storage.load());
  const ballot = new Ballot(panels);
  const counter = new VoteCounter({ tally, ballot, storage, view });
  view.showVotes(tally.votes);

  const onEvent = (event) => counter.handle(event);
  if (testing) simulateLiveEvents(onEvent, { gifts: panels.map((panel) => panel.gift) });
  else listenLiveEvents(onEvent);
}

main().catch((error) => {
  console.error(error);
  document.querySelector('#legenda').textContent = error.message;
});
