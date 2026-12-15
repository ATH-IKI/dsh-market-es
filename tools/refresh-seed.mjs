// Regenera seed/cache.json a partir de la caché viva de ESTA PC.
// Mantenimiento: correr justo antes de publicar (npm version && push).
// No se empaqueta (no está en "files" de package.json).
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(homedir(), '.dsh', 'dsh-market-es', 'cache.json');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'cache.json');

const raw = JSON.parse(readFileSync(SRC, 'utf8'));
const seed = {};
let kept = 0;
for (const k of Object.keys(raw).sort()) {
  if (!k.startsWith('es:')) continue;
  const v = raw[k];
  if (typeof v !== 'string' || !v.trim()) continue;
  seed[k] = v;
  kept += 1;
}
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(seed, null, 1));
console.log('seed: ' + kept + ' entradas | ' + statSync(OUT).size + ' bytes → ' + OUT);
