import { VoterNames } from './voter-names.js';

const formatNumber = (n) => n.toLocaleString('pt-BR');
const votesWord = (n) => (n === 1 ? 'voto' : 'votos');

export class OverlayView {
  #votesElements = new Map();
  #voterNames = new Map();

  constructor(screen, panels) {
    this.badges = panels.map((panel) => {
      const overlay = document.createElement('div');
      overlay.className = `painel ${panel.place}`;
      overlay.innerHTML = `<div class="numero" style="color: ${panel.color}">${panel.number}</div><div class="votos"></div>`;
      screen.append(overlay);
      this.#votesElements.set(panel.number, overlay.querySelector('.votos'));
      this.#voterNames.set(panel.number, new VoterNames(overlay, panel.color));
      return overlay.querySelector('.numero');
    });
    screen.querySelector('#legenda .presentes').innerHTML = panels
      .map((panel) => `<img src="${panel.giftIcon}" alt=""><span>${panel.giftLabel}</span><span>=</span><span>1 voto no ${panel.number}</span>`).join('');
  }

  showVoter(number, name, count) {
    this.#voterNames.get(number)?.add(`${name} · ${formatNumber(count)}`);
  }

  showVotes(votes, changed) {
    for (const [number, element] of this.#votesElements) {
      const count = votes[number] ?? 0;
      element.innerHTML = `${formatNumber(count)}<span>${votesWord(count)}</span>`;
      if (number === changed) {
        element.classList.add('subiu');
        setTimeout(() => element.classList.remove('subiu'), 150);
      }
    }
  }
}
