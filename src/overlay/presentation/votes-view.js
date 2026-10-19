const CELEBRATION_SECONDS = 3;
const CONFETTI_PIECES = 80;

export class VotesView {
  constructor({ panels, overlay, stage, confetti }) {
    this.panels = panels;
    this.overlay = overlay;
    this.stage = stage;
    this.confetti = confetti;
  }

  showVotes(votes, received) {
    this.overlay.showVotes(votes, received?.number);
    if (!received) return;
    this.overlay.showVoter(received.number, received.voter, received.votes);
    const index = this.panels.findIndex((panel) => panel.number === received.number);
    this.stage.celebrate(index, CELEBRATION_SECONDS);
    this.confetti.burst(index, CONFETTI_PIECES);
  }
}
