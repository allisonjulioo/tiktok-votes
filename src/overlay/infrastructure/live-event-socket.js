export function listenLiveEvents(onEvent) {
  const socket = new WebSocket(`ws://${location.host}/eventos`);
  socket.onmessage = (message) => onEvent(JSON.parse(message.data));
  socket.onclose = () => setTimeout(() => listenLiveEvents(onEvent), 3000);
}
