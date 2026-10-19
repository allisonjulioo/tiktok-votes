import { WebSocketServer } from 'ws';

export class EventBroadcaster {
  #sockets;

  constructor(server, path) {
    this.#sockets = new WebSocketServer({ server, path });
  }

  publish(event) {
    const text = JSON.stringify(event);
    for (const client of this.#sockets.clients) {
      if (client.readyState === client.OPEN) client.send(text);
    }
  }
}
