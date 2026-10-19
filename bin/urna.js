#!/usr/bin/env node
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { startUrna } from '../src/server/start-urna.js';

const USAGE = 'Uso: urna usuario_da_live [--porta 8000] [--pasta caminho/do/conteudo]';
const DEFAULT_CONTENT = fileURLToPath(new URL('../conteudo/', import.meta.url));

function fail(message) {
  console.error(message);
  process.exit(1);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: { porta: { type: 'string', default: '8000' }, pasta: { type: 'string' } },
  });
} catch (error) {
  fail(`${error.message}\n${USAGE}`);
}

const [username] = args.positionals;
const port = Number(args.values.porta);
if (!username || !Number.isInteger(port)) fail(USAGE);

startUrna({
  username,
  port,
  contentFolder: args.values.pasta ? resolve(args.values.pasta) : DEFAULT_CONTENT,
});
