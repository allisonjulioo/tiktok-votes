import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { EventBroadcaster } from './event-broadcaster.js';
import { serveFiles } from './serve-files.js';
import { TikTokLiveSource } from './tiktok-live-source.js';

const OVERLAY_FOLDER = fileURLToPath(new URL('../overlay/', import.meta.url));
const EVENTS_PATH = '/eventos';

export function startUrna({ username, contentFolder, port }) {
  const server = createServer(serveFiles([OVERLAY_FOLDER, contentFolder]));
  server.on('error', (error) => {
    console.error(`Falha ao abrir a porta ${port}: ${error.message}`);
    process.exit(1);
  });
  const broadcaster = new EventBroadcaster(server, EVENTS_PATH);
  server.listen(port, () => {
    console.log(`Página em http://localhost:${port} (conteúdo de ${contentFolder})`);
    new TikTokLiveSource(username).start((event) => broadcaster.publish(event));
  });
}
