import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Ballot } from '../src/overlay/domain/ballot.js';
import { Tally } from '../src/overlay/domain/tally.js';

describe('Ballot', () => {
  const ballot = new Ballot([{ number: 13, gift: 'Rose' }, { number: 22, gift: 'White Rose' }]);

  it('liga cada presente ao número dele', () => {
    assert.equal(ballot.numberFor({ name: 'Rose' }), 13);
    assert.equal(ballot.numberFor({ name: 'White Rose' }), 22);
  });

  it('não diferencia maiúsculas e minúsculas', () => {
    assert.equal(ballot.numberFor({ name: 'white rose' }), 22);
  });

  it('não vota com outro presente', () => {
    assert.equal(ballot.numberFor({ name: 'Doughnut' }), null);
    assert.equal(ballot.numberFor({}), null);
  });
});

describe('Tally', () => {
  it('soma os votos ao número', () => {
    const tally = new Tally([13, 22]);
    tally.add(22, 3);
    assert.deepEqual(tally.votes, { 13: 0, 22: 3 });
  });

  it('retoma a contagem gravada e ignora números que saíram da configuração', () => {
    const tally = new Tally([13, 22], { votes: { 13: 7, 45: 3 }, teams: { ana: 13 } });
    assert.deepEqual(tally.votes, { 13: 7, 22: 0 });
  });

  it('grava no mesmo formato que lê', () => {
    const tally = new Tally([13, 22]);
    tally.add(13, 1);
    const copy = new Tally([13, 22], JSON.parse(JSON.stringify(tally)));
    assert.deepEqual(copy.toJSON(), tally.toJSON());
  });
});
