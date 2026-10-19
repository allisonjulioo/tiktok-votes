import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

export function serveFiles(folders) {
  const roots = folders.map((folder) => resolve(folder));
  return async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply(response, 405);
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
      return reply(response, 400);
    }
    if (path.endsWith('/')) path += 'index.html';

    for (const root of roots) {
      const file = join(root, path);
      if (!file.startsWith(root + sep)) continue;
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) continue;
      response.writeHead(200, {
        'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
        'Content-Length': info.size,
        'Cache-Control': 'no-cache',
      });
      if (request.method === 'HEAD') return response.end();
      return createReadStream(file).pipe(response);
    }
    reply(response, 404);
  };
}

function reply(response, status) {
  response.writeHead(status).end();
}
