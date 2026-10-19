import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { VoteCounter } from '../src/overlay/application/vote-counter.js';
import { Ballot } from '../src/overlay/domain/ballot.js';
import { Tally } from '../src/overlay/domain/tally.js';

describe('VoteCounter', () => {
  let saves;
  let shown;
  let counter;

  beforeEach(() => {
    saves = 0;
    shown = [];
    counter = new VoteCounter({
      tally: new Tally([13, 22]),
      ballot: new Ballot([{ number: 13, gift: 'Rose' }, { number: 22, gift: 'White Rose' }]),
      storage: { save: () => saves++ },
      view: { showVotes: (votes, received) => shown.push({ votes: { ...votes }, received }) },
    });
  });

  it('conta um voto por rosa para o número da cor', () => {
    counter.handle({ type: 'gift', user: 'ana', nickname: 'Ana', name: 'Rose', count: 3 });
    counter.handle({ type: 'gift', user: 'bia', name: 'White Rose', count: 1 });
    assert.deepEqual(shown, [
      { votes: { 13: 3, 22: 0 }, received: { number: 13, votes: 3, voter: 'Ana' } },
      { votes: { 13: 3, 22: 1 }, received: { number: 22, votes: 1, voter: 'bia' } },
    ]);
    assert.equal(saves, 2);
  });

  it('ignora outros presentes e comentários', () => {
    counter.handle({ type: 'gift', name: 'Doughnut', count: 5 });
    counter.handle({ type: 'chat', text: '13' });
    assert.deepEqual(shown, []);
    assert.equal(saves, 0);
  });
});
