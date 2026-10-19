import { ControlEvent, TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import { toGiftEvent } from './tiktok-events.js';

const RETRY_DELAY_MS = 10000;

export class TikTokLiveSource {
  #username;
  #connection;
  #retry = null;

  constructor(username) {
    this.#username = username;
    this.#connection = new TikTokLiveConnection(username, {});
  }

  start(onEvent) {
    this.#connection.on(WebcastEvent.GIFT, (data) => {
      const gift = toGiftEvent(data);
      if (!gift) return;
      console.log(`Presente: ${gift.user} enviou ${gift.count}x ${gift.name} (código ${gift.giftId}, ${gift.coins} moedas)`);
      onEvent(gift);
    });
    this.#connection.on(ControlEvent.DISCONNECTED, () => this.#scheduleRetry('Desconectado da live'));
    this.#connect();
  }

  async #connect() {
    try {
      const state = await this.#connection.connect();
      console.log(`Conectado à live de ${this.#username} (sala ${state.roomId})`);
    } catch (error) {
      this.#scheduleRetry(`Falha ao conectar: ${error.message}`);
    }
  }

  #scheduleRetry(reason) {
    if (this.#retry) return;
    console.error(`${reason}. Nova tentativa em ${RETRY_DELAY_MS / 1000} s.`);
    this.#retry = setTimeout(() => {
      this.#retry = null;
      this.#connect();
    }, RETRY_DELAY_MS);
  }
}
