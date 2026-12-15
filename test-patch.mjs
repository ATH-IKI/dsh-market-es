// Prueba local del parche (no toca el archivo instalado). Ejecutar con el
// Electron-as-Node del Harness. Los .tmp se auto-borran.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REAL = 'C:/Users/Ikiari/.dsh/profiles/desktop/node_modules/dshmarket/lib/registry.js';
const { __test } = await import('./index.js');

const src = readFileSync(REAL + '.dshme-orig', 'utf8'); // siempre contra el original
const at = src.indexOf(__test.ANCHOR);
console.log('ANCLA loadRegistry:', at >= 0 ? 'OK @' + at : '*** FALLO ***');
if (at < 0) process.exit(1);

const patched =
  src.slice(0, at) +
  'function loadRegistryBase(region = activeRegion()) {' +
  src.slice(at + __test.ANCHOR.length) +
  __test.PATCH_WRAPPER;

writeFileSync('.tmp-registry-patched.mjs', patched, 'utf8');
const chk = spawnSync(process.execPath, ['--check', '.tmp-registry-patched.mjs'], {
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  encoding: 'utf8',
});
console.log('syntax --check:', chk.status === 0 ? 'OK' : '*** FALLO ***\n' + chk.stderr);
if (chk.status !== 0) process.exit(1);

// Runtime: burlas de activeRegion/loadRegistryBase + host falso (peek/translate).
const mock =
  "const MOCK = { plugins: [{ name: 'a', description: { en: 'Hello world plugin' } }, { name: 'b', description: 'Plain text one' }], count: 2 };\n" +
  'const activeRegion = () => "us";\n' +
  'function loadRegistryBase() { return Promise.resolve(MOCK); }\n' +
  __test.PATCH_WRAPPER;
writeFileSync('.tmp-mock-wrap.mjs', mock, 'utf8');

const fake = new Map(); // caché del host falso
let fired = 0;
globalThis[Symbol.for('dsh-market-es.state')] = { enabled: true };
globalThis[Symbol.for('dsh-market-es.translate')] = async (t) => {
  fired += 1;
  const out = '[ES] ' + t;
  fake.set(t, out); // el host real rellena su caché; aquí la peek
  return out;
};
globalThis[Symbol.for('dsh-market-es.peek')] = (t) => fake.get(t);

const m = await import(pathToFileURL('.tmp-mock-wrap.mjs').href);
const r1 = await m.loadRegistry();
console.log('1ª lectura (fría, sin bloquear):', r1.plugins.every((p) => !String(p.description.en ?? '').startsWith('[ES]')) ? 'OK EN' : '*** ROTO ***');
console.log('  traducciones disparadas al fondo:', fired === 2 ? 'OK (2)' : '*** ' + fired + ' ***');
const r2 = await m.loadRegistry();
console.log('2ª lectura:', JSON.stringify(r2.plugins[0].description), '|', JSON.stringify(r2.plugins[1].description));
console.log('  ES visible:', String(r2.plugins[0].description.en).startsWith('[ES]') && String(r2.plugins[1].description.es).startsWith('[ES]') ? 'OK' : '*** ROTO ***');
const r3 = await m.loadRegistry();
console.log('memo identidad (paging):', r2 === r3 ? 'OK' : '*** ROTO ***');
console.log('copias (original sin mutar):', typeof r1.plugins[1].description === 'string' ? 'OK (r1 conserva el str base)' : '*** ROTO ***');

globalThis[Symbol.for('dsh-market-es.state')].enabled = false;
const rOff = await m.loadRegistry();
console.log('toggle OFF → inglés:', String(rOff.plugins[0].description.en).startsWith('[ES]') ? '*** ROTO (memo) ***' : 'OK');
globalThis[Symbol.for('dsh-market-es.state')].enabled = true;
const rBack = await m.loadRegistry();
console.log('toggle ON de vuelta (memo):', String(rBack.plugins[0].description.en).startsWith('[ES]') ? 'OK' : '*** ROTO ***');

/* ---- v2.0.1: válvula antiavalancha en makeTranslate (cero red real) ---- */
{
  const { makeTranslate, hash32 } = __test;
  const cache = { ['es:' + hash32('cached text')]: 'texto en español' };
  const state = { enabled: true };
  let calls = 0;
  let activeCalls = 0;
  let maxActiveCalls = 0;
  const ctx = {
    get: () => ({
      resolve: (spec) => spec,
      translate: async (spec) => {
        calls += 1;
        activeCalls += 1;
        maxActiveCalls = Math.max(maxActiveCalls, activeCalls);
        await new Promise((r) => setTimeout(r, 20));
        activeCalls -= 1;
        if (String(spec.text).includes('boom')) throw new Error('red caída');
        return '[ES] ' + spec.text;
      },
    }),
  };
  const tr = makeTranslate(ctx, state, cache, null, {
    maxActive: 2,
    minGapMs: 10,
    failTtlMs: 60000,
    noGtx: true,
  });

  const hit = await tr('cached text');
  console.log('caché hit sin tocar red:', hit === 'texto en español' && calls === 0 ? 'OK' : '*** ROTO ***');

  const many = await Promise.all(Array.from({ length: 10 }, (_, i) => tr('text number ' + i)));
  const okMany = many.every((out, i) => out === '[ES] text number ' + i);
  console.log(
    'avalancha 10 → todas salen con ≤2 en vuelo:',
    okMany && maxActiveCalls <= 2 ? 'OK (máx ' + maxActiveCalls + ')' : '*** ROTO (máx ' + maxActiveCalls + ') ***',
  );

  const f1 = await tr('this will boom');
  const callsAfterFirstFail = calls;
  const f2 = await tr('this will boom');
  console.log(
    'fallo → inglés + backoff (no reintenta):',
    f1 === 'this will boom' && f2 === 'this will boom' && calls === callsAfterFirstFail ? 'OK' : '*** ROTO ***',
  );
}

try {
  unlinkSync('.tmp-registry-patched.mjs');
  unlinkSync('.tmp-mock-wrap.mjs');
} catch {
  /* ya borrados */
}
console.log('fin');
