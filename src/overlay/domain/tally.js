export class Tally {
  constructor(numbers, saved = null) {
    this.votes = Object.fromEntries(numbers.map((n) => [n, saved?.votes?.[n] ?? 0]));
  }

  add(number, votes) {
    this.votes[number] += votes;
  }

  toJSON() {
    return { votes: this.votes };
  }
}
