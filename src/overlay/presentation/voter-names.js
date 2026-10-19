const SHOW_MS = 1000;
const MAX_WAITING = 10;

export class VoterNames {
  #element;
  #waiting = [];
  #showing = false;

  constructor(container, color) {
    this.#element = document.createElement('div');
    this.#element.className = 'votante';
    this.#element.style.color = color;
    container.append(this.#element);
  }

  add(name) {
    if (!name || this.#waiting.length >= MAX_WAITING) return;
    this.#waiting.push(name);
    if (!this.#showing) this.#showNext();
  }

  #showNext() {
    const name = this.#waiting.shift();
    this.#showing = name !== undefined;
    this.#element.classList.remove('visivel');
    if (!this.#showing) return;
    this.#element.textContent = name;
    void this.#element.offsetWidth;
    this.#element.classList.add('visivel');
    setTimeout(() => this.#showNext(), SHOW_MS);
  }
}
