export class VoteCounter {
  constructor({ tally, ballot, storage, view }) {
    this.tally = tally;
    this.ballot = ballot;
    this.storage = storage;
    this.view = view;
  }

  handle(event) {
    if (event.type !== 'gift') return;
    const number = this.ballot.numberFor(event);
    if (number === null) return;
    const votes = event.count ?? 1;
    this.tally.add(number, votes);
    this.storage.save(this.tally);
    this.view.showVotes(this.tally.votes, { number, votes, voter: event.nickname || event.user });
  }
}
