export class Ballot {
  #numbers = new Map();

  constructor(candidates) {
    for (const { gift, number } of candidates) this.#numbers.set(gift.toLowerCase(), number);
  }

  numberFor({ name }) {
    return this.#numbers.get(name?.toLowerCase()) ?? null;
  }
}
