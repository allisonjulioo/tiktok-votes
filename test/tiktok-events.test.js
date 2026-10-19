import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toGiftEvent } from '../src/server/tiktok-events.js';

describe('toGiftEvent', () => {
  const rose = { type: 1, name: 'Rose', diamondCount: 1 };
  const event = (fields) => ({ user: { displayId: 'ana', nickname: 'Ana' }, giftId: '5655', gift: rose, ...fields });

  it('ignora os eventos de uma sequência antes do último', () => {
    assert.equal(toGiftEvent(event({ repeatEnd: 0, repeatCount: 3 })), null);
  });

  it('conta a sequência inteira no último evento', () => {
    assert.deepEqual(
      toGiftEvent(event({ repeatEnd: 1, repeatCount: 13 })),
      { type: 'gift', user: 'ana', nickname: 'Ana', giftId: 5655, name: 'Rose', coins: 1, count: 13 },
    );
  });

  it('conta um presente fora de sequência uma vez', () => {
    const lion = { type: 2, name: 'Lion', diamondCount: 29999 };
    assert.equal(toGiftEvent(event({ gift: lion, repeatEnd: 0 })).count, 1);
  });
});
