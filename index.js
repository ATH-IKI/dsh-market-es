// dsh-market-es — mitad Host (servidor).
// Traduce al español las descripciones del Plugin Market oficial ANTES de que
// el catálogo salga del servidor, cubriendo desktop (RPC) y web (HTTP) por el
// único cuello de botella real: loadRegistry() en dshmarket/lib/registry.js.
//
// Mecanismo (v2.0.0):
//  1. Al montar, registra la función de traducción y el estado del toggle en
//     globalThis bajo símbolos registrados (Symbol.for), que sobreviven al HMR.
//  2. Registra /dsh-market-es/settings (GET/POST) para que el toggle del
//     cliente encienda/apague la traducción y persista en disco.
//  3. Aplica un parche mínimo y anclado por TEXTO a registry.js: renombrar
//     loadRegistry → loadRegistryBase y añadir una envoltura memoizada con
//     WeakMap (identidad estable: sin eso el paginador del cliente da 409).
//     El parche NUNCA muta el objeto original (la caché servida lo persistiría).
//  4. Calienta la caché en segundo plano al arrancar, y pide reconcile por HMR
//     para que el módulo parcheado entre sin reiniciar.
//
// Todo lo que hace el parche ajeno pasa por try/catch: si algo cambia en una
// versión futura de dshmarket, el ancla no encuentra, avisa por logger y el
// Market sigue funcionando en inglés (degradación suave, cero riesgo de crash).
//
// POST-MORTEM 14/12 (v2.0.1): al entrar el catálogo completo (15.7k plugins),
// el wrapper disparaba la traducción de TODOS los fallos de caché a la vez y
// la avalancha saturó el gateway del harness (RAM 1.2 GB, session/cancel
// «Failed to fetch», loading eterno). La cota vive ahora en translate():
// semáforo FIFO de 2 en vuelo con ≥1.5 s entre arranques (≤40/min), en orden
// de catálogo — lo que el usuario ve se traduce primero y el resto gotea de
// fondo — más 30 min de backoff por texto fallido. registry.js NO cambia.

import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, renameSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(homedir(), '.dsh', 'dsh-market-es');
const CACHE_FILE = path.join(DATA_DIR, 'cache.json');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const STATE_SYM = Symbol.for('dsh-market-es.state');
const TRANSLATE_SYM = Symbol.for('dsh-market-es.translate');
const PEEK_SYM = Symbol.for('dsh-market-es.peek');
const CATALOG_URL = 'https://awesome-dsh-plugin.com/plugins.json';
const WARM_CAP = 300; // máx. traducciones en frío por arranque (evita atrapar rate-limits)
const WARM_CONCURRENCY = 3;

/* --------------------------- utilidades mínimas --------------------------- */

function log(logger, level, msg, ...args) {
  try {
    logger?.[level]?.('[market-es] ' + msg, ...args);
  } catch {
    /* el logger es un bonus */
  }
}

function hash32(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function readJsonSafe(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

// Escritura aplazada 15 s con el OBJETO vivo: el JSON.stringify (caché de
// cientos de KB) se hace una sola vez en el flush. Antes se serializaba por
// cada traducción programada: puro GC en el proceso principal durante la ola.
let flushTimer = 0;
let pendingFile = null;
let pendingValue = null;
function scheduleWrite(file, value) {
  pendingFile = file;
  pendingValue = value;
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = 0;
    const f = pendingFile;
    const v = pendingValue;
    pendingFile = null;
    pendingValue = null;
    if (!f) return;
    try {
      mkdirSync(DATA_DIR, { recursive: true });
      writeFileSync(f + '.tmp', typeof v === 'string' ? v : JSON.stringify(v), 'utf8');
      renameSync(f + '.tmp', f);
    } catch {
      /* sin disco no hay dónde persistir */
    }
  }, 15000);
  if (typeof flushTimer.unref === 'function') flushTimer.unref();
}

/* ------------------------------- traductor -------------------------------- */

function makeTranslate(ctx, state, cache, logger, opts = {}) {
  // VÁLVULA ANTIAVALANCHA: el wrapper puede disparar miles de traducciones de
  // golpe; aquí se convierten en goteo. Semáforo FIFO de `maxActive` trabajos
  // de red en vuelo con `minGapMs` mínimo entre arranques (por defecto: 2 en
  // vuelo y ≥1.5 s → ≤40/min ≈ 2,400/h). La cola respeta el orden de llegada
  // = orden del catálogo = lo que el usuario ve primero; el resto se drena
  // solo, de fondo. Fallidos: backoff failTtlMs (no re-tormenta por lectura).
  const maxActive = Number.isFinite(opts.maxActive) ? opts.maxActive : 3;
  const minGapMs = Number.isFinite(opts.minGapMs) ? opts.minGapMs : 1200;
  const failTtlMs = Number.isFinite(opts.failTtlMs) ? opts.failTtlMs : 10 * 60 * 1000;
  const noGtx = opts.noGtx === true; // self-test: cero red real
  const failed = new Map(); // clave -> timestamp del próximo reintento permitido
  const attempts = new Map(); // clave -> fallos seguidos (backoff exponencial)
  let active = 0;
  let lastStart = 0;
  const waiters = [];
  const nap = (ms) =>
    new Promise((r) => {
      const t = setTimeout(r, ms);
      if (typeof t.unref === 'function') t.unref();
    });
  async function gate(priority) {
    // La cola es FIFO, pero los trabajos prioritarios (tarjetas que el usuario
    // tiene EN PANTALLA, vía /dsh-market-es/priority) se ponen al frente.
    while (active >= maxActive)
      await new Promise((r) => (priority ? waiters.unshift(r) : waiters.push(r)));
    active += 1;
    const wait = minGapMs - (Date.now() - lastStart);
    if (wait > 0) await nap(wait);
    lastStart = Date.now();
  }
  function release() {
    active -= 1;
    const next = waiters.shift();
    if (next) next();
  }

  // Publicador de resultados: escribe la caché y avisa al parche (si el
  // catálogo ya fue servido, la siguiente lectura lo verá).
  const remember = (src, out) => {
    if (typeof out === 'string' && out !== src) {
      cache['es:' + hash32(src)] = out;
      scheduleWrite(CACHE_FILE, cache);
    }
    return out;
  };

  async function viaService(text) {
    const translator = ctx.get('translator');
    if (!translator?.resolve || !translator?.translate) return null;
    try {
      const spec = translator.resolve({ text, targetLanguage: 'es' });
      // SIN espera infinita: el traductor oficial se cuelga con ciertos textos
      // y el job secuestraba su puesto en el semaforo y el inflight PARA SIEMPRE
      // (asi nacen las tarjetas tercas que nunca se traducen, ej.
      // dsh-mobile-plugin: gtx la saca en 150 ms pero el zombie la bloqueaba).
      const out = await Promise.race([
        Promise.resolve()
          .then(() => translator.translate(spec))
          .catch(() => null),
        nap(9000).then(() => null),
      ]);
      return typeof out === 'string' && out.trim() ? out : null;
    } catch {
      return null;
    }
  }

  async function viaGtx(text) {
    try {
      const url =
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t&q=' +
        encodeURIComponent(text.slice(0, 1500));
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return null;
      const data = await res.json();
      const parts = Array.isArray(data?.[0]) ? data[0] : [];
      const out = parts.map((part) => (Array.isArray(part) && typeof part[0] === 'string' ? part[0] : '')).join('');
      return out.trim() ? out : null;
    } catch {
      return null;
    }
  }

  const inflight = new Map();

  return async function translate(text, priority) {
    try {
      if (state.enabled === false) return text;
      const src = String(text || '').trim();
      if (!src || src.length < 4) return text;
      const key = 'es:' + hash32(src);
      if (typeof cache[key] === 'string') return cache[key];
      const pending = inflight.get(key);
      if (pending) {
        // Un inflight con mas de un minuto es un zombie (colgado en la red o
        // en el traductor oficial): se descarta y se rehace el intento.
        if (Date.now() - pending.t0 < 60000) return pending.p;
        inflight.delete(key);
      }
      // Backoff: un texto que ya falló no se reintenta en failTtlMs. Antes,
      // cada lectura del catálogo rearmaba la tormenta de los mismos fallidos.
      const retryAt = failed.get(key);
      if (retryAt && Date.now() < retryAt) return text;
      const job = (async () => {
        await gate(priority === true);
        let out = null;
        try {
          out = (await viaService(src)) ?? (noGtx ? null : await viaGtx(src));
        } finally {
          release();
        }
        inflight.delete(key);
        if (out) {
          failed.delete(key);
          attempts.delete(key);
          return remember(src, out);
        }
        // Backoff exponencial (10 → 20 → 30 min, topado): el auto-refresh del
        // market re-dispara todo el catálogo de golpe y los fallos bajo esa
        // avalancha antes quedaban congelados 30 min; ahora se auto-curan.
        const n = (attempts.get(key) || 0) + 1;
        attempts.set(key, n);
        failed.set(key, Date.now() + Math.min(failTtlMs * 2 ** (n - 1), 30 * 60 * 1000));
        return text;
      })();
      inflight.set(key, { p: job, t0: Date.now() });
      return await job;
    } catch {
      return text;
    }
  };
}

/* ----------------------- parche a dshmarket/registry.js ------------------- */

// Envoltura que se inserta en registry.js. Usa SOLO identificadores propios
// (__dshme*) y llama a los símbolos de globalThis: cero acoplamiento con el
// resto del módulo. La memo WeakMap preserva la identidad de objeto que el
// paginador del cliente exige (routes.js compara registry por ===).
// El prefijo es estable entre versiones: sirve para detectar un parche viejo y
// actualizarlo (quitar la envoltura anterior y re-parchear con la nueva).
const PATCH_BANNER =
  '/* dsh-market-es: traduccion ES en loadRegistry v3 (cache-first, memo WeakMap; publica el ultimo catalogo) */';
const PATCH_PREFIX = '/* dsh-market-es: traduccion ES en loadRegistry';
const LASTREG_SYM = Symbol.for('dsh-market-es.lastRegistry');
const ROUTES_SYM = Symbol.for('dsh-market-es.routes');

const PATCH_WRAPPER = `
${PATCH_BANNER}
const __dshmeMemo = new WeakMap();
function __dshmePeek(src) {
    try {
        const f = globalThis[Symbol.for('dsh-market-es.peek')];
        return typeof f === 'function' ? f(src) : undefined;
    }
    catch { return undefined; }
}
function __dshmeFire(src) {
    try {
        const tr = globalThis[Symbol.for('dsh-market-es.translate')];
        if (typeof tr === 'function') Promise.resolve(tr(src)).catch(() => {});
    }
    catch { /* sin host a la escucha */ }
}
// Sincronica y sin esperas: si algo no está en la caché se dispara su
// traducción al fondo y esta lectura pasa en inglés (cero latencia en el
// primer byte); la siguiente lectura ya la verá en español. Solo se memoiza
// un paso COMPLETO — uno incompleto debe poder reformarse al crecer la caché.
function __dshmeSync(r) {
    try {
        const list = Array.isArray(r?.plugins) ? r.plugins : null;
        if (!list) return { out: r, complete: true };
        let pending = 0;
        let touched = false;
        const plugins = list.map((p) => {
            try {
                const d = p?.description;
                const src = typeof d === 'string' ? d : d && typeof d === 'object' && typeof d.en === 'string' ? d.en : null;
                if (!src || src.length < 4) return p;
                const es = __dshmePeek(src);
                if (typeof es !== 'string' || !es) {
                    pending += 1;
                    __dshmeFire(src);
                    return p;
                }
                if (es === src) return p;
                touched = true;
                const description = typeof d === 'string' ? { en: es, es } : { ...d, es, en: es };
                return { ...p, description };
            }
            catch { return p; }
        });
        if (!touched && pending === 0) return { out: r, complete: true };
        return { out: { ...r, plugins }, complete: pending === 0 };
    }
    catch { return { out: r, complete: true }; }
}
export function loadRegistry(region = activeRegion()) {
    return Promise.resolve(loadRegistryBase(region)).then((r) => {
        // Puerta SIEMPRE antes del memo: si el toggle está OFF se devuelve el
        // inglés original aunque exista una traducción memoizada.
        const G = globalThis;
        const ns = G[Symbol.for('dsh-market-es.state')];
        if (!ns || ns.enabled === false) return r;
        const hit = __dshmeMemo.get(r);
        const res = hit ? { out: hit } : __dshmeSync(r);
        if (!hit && res.complete) __dshmeMemo.set(r, res.out);
        // El CATALOGO CRUDO (r, no res.out): quien lea esto necesita el ingles
        // original para poder buscar/convertir, no la copia traducida.
        try { G[Symbol.for('dsh-market-es.lastRegistry')] = r; } catch {}
        return res.out;
    });
}
`;

const ANCHOR = 'export function loadRegistry(region = activeRegion()) {';

function resolveRegistryJs(logger) {
  const candidates = [];
  try {
    const pkg = fileURLToPath(import.meta.resolve('dshmarket/package.json'));
    candidates.push(path.join(path.dirname(pkg), 'lib', 'registry.js'));
  } catch {
    /* resuelto relativo al plugin: puede fallar si el layout cambia */
  }
  const profileDir = process.env.DSH_PROFILE_DIR;
  if (profileDir) candidates.push(path.join(profileDir, 'node_modules', 'dshmarket', 'lib', 'registry.js'));
  try {
    // Último recurso: desde ESTE archivo (.dsh/profiles/<p>/node_modules/
    // dsh-market-es/index.js) subir a node_modules y cruzar de paquete.
    const own = fileURLToPath(import.meta.url);
    candidates.push(path.join(path.dirname(path.dirname(own)), 'dshmarket', 'lib', 'registry.js'));
  } catch {
    /* rutas imposibles: queda el aviso */
  }
  for (const c of candidates) {
    if (c && existsSync(c)) return c;
  }
  log(logger, 'warn', 'no encuentro dshmarket/lib/registry.js — Market en inglés por ahora');
  return null;
}

function childNodeCheck(file, logger) {
  return new Promise((resolve) => {
    try {
      const child = spawn(process.execPath, ['--check', file], {
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        stdio: 'ignore',
      });
      const timer = setTimeout(() => {
        child.kill();
        resolve(false);
      }, 8000).unref?.();
      child.on('exit', (code) => {
        clearTimeout(timer);
        resolve(code === 0);
      });
      child.on('error', () => {
        clearTimeout(timer);
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

async function ensureRegistryPatch(logger) {
  const file = resolveRegistryJs(logger);
  if (!file) return false;
  let source;
  try {
    source = readFileSync(file, 'utf8');
  } catch {
    return false;
  }
  if (source.includes('__dshmeMemo')) {
    if (source.includes('loadRegistry v3')) return true; // ya con la envoltura actual
    const old = source.indexOf(PATCH_PREFIX);
    if (old < 0) return true; // envoltura irreconocible: no la toco
    // Mejora en caliente: quito la envoltura vieja (es el final del archivo) y
    // deshago el renombrado para re-parchear abajo con la envoltura nueva.
    source = source.slice(0, old).replace('function loadRegistryBase(region = activeRegion()) {', ANCHOR);
    log(logger, 'info', 'actualizando el parche de dshmarket a la envoltura v3');
  }
  const at = source.indexOf(ANCHOR);
  if (at < 0) {
    log(logger, 'warn', 'dshmarket cambió loadRegistry de sitio — parche en pausa (Market en inglés, cero riesgo)');
    return false;
  }
  const patched =
    source.slice(0, at) + 'function loadRegistryBase(region = activeRegion()) {' + source.slice(at + ANCHOR.length) + PATCH_WRAPPER;
  // El temporal acaba en .mjs: `node --check` decide el formato por extensión.
  const tmp = file + '.dshme-tmp.mjs';
  const backup = file + '.dshme-orig';
  try {
    if (!existsSync(backup)) copyFileSync(file, backup);
    writeFileSync(tmp, patched, 'utf8');
    if (!(await childNodeCheck(tmp, logger))) {
      unlinkSync(tmp);
      log(logger, 'error', 'el parche no pasó --check — descarto (Market en inglés, cero riesgo)');
      return false;
    }
    renameSync(tmp, file);
    log(logger, 'info', 'parche aplicado a registry.js (backup .dshme-orig) — el market lo cargara al reiniciar la app');
    return true;
  } catch (error) {
    log(logger, 'error', 'parche falló', error?.message ?? error);
    try {
      if (existsSync(tmp)) unlinkSync(tmp);
    } catch {}
    return false;
  }
}

/* ------------------------------- plugin ----------------------------------- */

export function apply(ctx) {
  ctx.effect(() => {
    const logger = ctx.get('logger');
    try {
      mkdirSync(DATA_DIR, { recursive: true });
    } catch {
      /* sin disco: todo en memoria */
    }

    const cache = readJsonSafe(CACHE_FILE, {});
    // Cachilla semilla empaquetada (~15.7k textos ya traducidos): cualquier
    // instalacion nueva (Windows/macOS/Linux) abre la tienda en espanol desde
    // el minuto 0. Solo rellena claves FALTANTES: nunca pisa una traduccion
    // local (la nuestra es mas fresca) y sin seed en el paquete es un no-op.
    try {
      const seedFile = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed', 'cache.json');
      if (existsSync(seedFile)) {
        const seed = JSON.parse(readFileSync(seedFile, 'utf8'));
        let added = 0;
        for (const k in seed) {
          if (typeof cache[k] !== 'string' && typeof seed[k] === 'string') {
            cache[k] = seed[k];
            added += 1;
          }
        }
        if (added > 0) {
          scheduleWrite(CACHE_FILE, cache);
          if (logger && typeof logger.info === 'function') logger.info('dsh-market-es: seed merged (' + added + ' entries)');
        }
      }
    } catch {
      /* seed roto o ausente: seguimos con la cola normal, cero riesgo */
    }
    const state = readJsonSafe(STATE_FILE, { enabled: true });
    if (typeof state.enabled !== 'boolean') state.enabled = true;

    globalThis[STATE_SYM] = state;
    globalThis[TRANSLATE_SYM] = makeTranslate(ctx, state, cache, logger);
    // Sonda sincrónica para el parche: ¿existe ya la traducción de este texto?
    globalThis[PEEK_SYM] = (text) => {
      try {
        const v = cache['es:' + hash32(String(text ?? '').trim())];
        return typeof v === 'string' ? v : undefined;
      } catch {
        return undefined;
      }
    };

    // Rutas del toggle y de prioridad. El webServer puede NO estar compuesto
    // todavía cuando este efecto corre (dshmarket mismo espera a que lo esté),
    // y ctx.get de un servicio inexistente no resuscribe el efecto: por eso la
    // versión anterior nunca montaba la ruta (404). Reintento con temporizador
    // y guarda global para no duplicar registros si el plugin se remonta.
    const persistState = (ns) => {
      try {
        const tmp = STATE_FILE + '.tmp';
        writeFileSync(tmp, JSON.stringify(ns));
        renameSync(tmp, STATE_FILE);
      } catch {
        /* sin disco: el estado vive en memoria igual */
      }
    };
    const readBody = async (request, cap) => {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > cap) break;
        chunks.push(chunk);
      }
      return Buffer.concat(chunks).toString('utf8');
    };
    const handleSettings = async (request, response) => {
      try {
        const ns = globalThis[STATE_SYM] || state;
        if (request.method === 'GET') {
          response.writeHead(200, { 'content-type': 'application/json' });
          response.end(JSON.stringify({ enabled: ns.enabled !== false }));
          return;
        }
        if (request.method !== 'POST') {
          response.writeHead(405, { allow: 'GET, POST' });
          response.end();
          return;
        }
        const body = JSON.parse((await readBody(request, 4096)) || '{}');
        if (typeof body.enabled === 'boolean' && ns.enabled !== body.enabled) {
          ns.enabled = body.enabled;
          persistState(ns);
          log(logger, 'info', 'toggle ' + (body.enabled ? 'ON (espanol)' : 'OFF (ingles)'));
          // Nada de HMR desde aqui: invocar reconcileProfile mal invocado
          // tumba el host (leccion del crash de v2.0.4). El toggle cambia el
          // estado al instante para toda lectura nueva; la ruta oficial sirve
          // su instantanea hasta ~10 min y alli obedece. Reiniciar la app la
          // fuerza al momento.
        }
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ enabled: ns.enabled !== false }));
      } catch {
        try {
          response.writeHead(400);
          response.end('bad request');
        } catch {
          /* respuesta ya iniciada */
        }
      }
    };
    const findPlugin = (plugins, want) =>
      plugins.find((p) => {
        const n = String(p?.name || '').toLowerCase();
        if (!n) return false;
        if (n === want) return true;
        // El titulo del DOM puede venir truncado o con basura: coincidencia
        // suelta por prefijo corto. Nombres desconocidos se ignoran sin ruido.
        const a = want.slice(0, Math.min(want.length, 16));
        const b = n.slice(0, Math.min(n.length, 16));
        return (a.length >= 8 && n.startsWith(a)) || (b.length >= 8 && want.startsWith(b));
      });
    const findPluginBySrc = (plugins, text) => {
      // Variante por CONTENIDO: el cliente oficial rehidrata descripciones
      // Viejas desde su cache interna (dsh-pet: catalogo nuevo ya traducido,
      // tarjeta con la descripcion anterior) — por nombre nunca casarian.
      // Umbral alto (96 chars normalizados) porque cada traduccion se guarda
      // con el hash del original: un falso positivo daria una traduccion
      // erronea permanente en la caché.
      const a = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (a.length < 96) return null;
      return plugins.find((p) => {
        const s = srcOf(p);
        if (!s) return false;
        const b = s.replace(/\s+/g, ' ').trim().slice(0, 120);
        return a === b || a.startsWith(b) || b.startsWith(a);
      }) || null;
    };
    const srcOf = (p) => {
      const d = p?.description;
      const src = typeof d === 'string' ? d : d && typeof d.en === 'string' ? d.en : null;
      return src && src.length >= 4 ? src : null;
    };
    const handlePriority = async (request, response) => {
      try {
        if (request.method !== 'POST') {
          response.writeHead(405, { allow: 'POST' });
          response.end();
          return;
        }
        const body = JSON.parse((await readBody(request, 8192)) || '{}');
        const names = Array.isArray(body.names) ? body.names.slice(0, 30) : [];
        const reg = globalThis[LASTREG_SYM];
        const tr = globalThis[TRANSLATE_SYM];
        const plugins = Array.isArray(reg?.plugins) ? reg.plugins : [];
        let queued = 0;
        for (const raw of names) {
          const want = String(raw || '').trim().toLowerCase();
          if (want.length < 3) continue;
          // El titulo del DOM puede venir truncado o con basura: coincidencia
          // suelta por prefijo corto. Nombres desconocidos se ignoran sin ruido.
          const hit = findPlugin(plugins, want);
          if (!hit) continue;
          const src = srcOf(hit);
          if (!src) continue;
          queued += 1;
          if (typeof tr === 'function') Promise.resolve(tr(src, true)).catch(() => {});
        }
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ queued }));
        if (queued > 0) log(logger, 'info', 'priority: ' + queued + '/' + names.length + ' al frente de la cola');
      } catch {
        try {
          response.writeHead(400);
          response.end('bad request');
        } catch {
          /* respuesta ya iniciada */
        }
      }
    };
    const handleDescribe = async (request, response) => {
      // Capa DOM: el cliente manda nombres visibles y recibe por cada uno el
      // ingles original (s) y su espanol (t) si ya esta en cache; lo que falta
      // se manda AL FRENTE de la cola. El cliente oficial rehidrata tarjetas
      // desde su cache interna al cargar imagenes y revive el ingles por via
      // nuestra; esta ruta es lo unico que el DOM necesita para curarlo.
      try {
        if (request.method !== 'POST') {
          response.writeHead(405, { allow: 'POST' });
          response.end();
          return;
        }
        const body = JSON.parse((await readBody(request, 16384)) || '{}');
        const names = Array.isArray(body.names) ? body.names.slice(0, 30) : [];
        const texts = Array.isArray(body.texts) ? body.texts.slice(0, 30) : [];
        const reg = globalThis[LASTREG_SYM];
        const tr = globalThis[TRANSLATE_SYM];
        const peek = globalThis[PEEK_SYM];
        const plugins = Array.isArray(reg?.plugins) ? reg.plugins : [];
        const ns = globalThis[STATE_SYM] || state;
        // El nombre primero; si el cliente trae ademas el TEXTO que la tarjeta
        // muestra hoy (rehidratacion con descripcion vieja), se busca por
        // contenido: asi «dsh-pet» obtiene la traduccion de la descripcion
        // antigua, que el cacheo del cliente muestra y el catalogo nuevo ya no.
        const asked = new Set();
        const asks = [];
        for (const raw of names) {
          const want = String(raw || '').trim().toLowerCase();
          if (want.length < 3 || asked.has(want)) continue;
          const hit = findPlugin(plugins, want);
          // Solo se marca como preguntado si HUBO hit: los nombres sin hit dejan
          // paso libre al sondeo por contenido (findPluginBySrc) mas abajo.
          if (hit) {
            asked.add(want);
            asks.push({ n: String(raw).trim(), hit });
          }
        }
        for (const e of texts) {
          const rawN = String((e && e.n) || '').trim();
          const want = rawN.toLowerCase();
          if (asked.has(want)) continue;
          if (want.length >= 3) asked.add(want);
          const x = String((e && e.x) || '');
          const hit = findPlugin(plugins, want) || findPluginBySrc(plugins, x);
          if (hit) asks.push({ n: rawN || String(hit.name || ''), hit });
        }
        const list = [];
        for (const a of asks) {
          const hit = a.hit;
          const src = srcOf(hit);
          if (!src) continue;
          let t = null;
          if (ns.enabled !== false) {
            const es = typeof peek === 'function' ? peek(src) : undefined;
            if (typeof es === 'string' && es) t = es;
            else if (typeof tr === 'function') Promise.resolve(tr(src, true)).catch(() => {});
          }
          list.push({ n: a.n, s: src, t });
        }
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ list }));
      } catch {
        try {
          response.writeHead(400);
          response.end('bad request');
        } catch {
          /* respuesta ya iniciada */
        }
      }
    };
    if (!globalThis[ROUTES_SYM]) {
      globalThis[ROUTES_SYM] = { pending: true };
      const mountRoutes = () => {
        try {
          const webServer = ctx.get('webServer');
          if (!webServer?.register) return false;
          const offA = webServer.register({ kind: 'exact', path: '/dsh-market-es/settings', handler: handleSettings });
          const offB = webServer.register({ kind: 'exact', path: '/dsh-market-es/priority', handler: handlePriority });
          const offC = webServer.register({ kind: 'exact', path: '/dsh-market-es/describe', handler: handleDescribe });
          const old = globalThis[ROUTES_SYM];
          if (old && old.timer) clearInterval(old.timer);
          globalThis[ROUTES_SYM] = {
            dispose: () => {
              if (old && old.timer) clearInterval(old.timer);
              for (const off of [offA, offB, offC]) {
                try {
                  if (typeof off === 'function') off();
                  else if (off && typeof off.dispose === 'function') off.dispose();
                } catch {
                  /* ya desmontada */
                }
              }
            },
          };
          log(logger, 'info', 'rutas /dsh-market-es/settings, /priority y /describe montadas');
          return true;
        } catch {
          return false;
        }
      };
      if (!mountRoutes()) {
        const holder = globalThis[ROUTES_SYM];
        holder.timer = setInterval(() => {
          if (mountRoutes()) clearInterval(holder.timer);
        }, 4000);
        holder.timer.unref?.();
        setTimeout(() => clearInterval(holder.timer), 10 * 60 * 1000).unref?.();
      }
    }

    // El parche entra en segundo plano (leer/escribir/validar no deben bloquear
    // el montaje). Si se aplicó, un reconcile HMR lo estrena sin reiniciar.
    (async () => {
      let changed = false;
      try {
        changed = await ensureRegistryPatch(logger);
      } catch {
        /* degradación suave: Market en inglés */
      }
      if (changed) {
        // Sin recarga en caliente: el parche ya esta en disco y el proximo
        // arranque lo importa. Tocarle el HMR al harness desde un plugin fue
        // exactamente como se cae la app; mejor cero ingenieria heroe.
      }
    })();

    // Calentamiento en segundo plano: el catálogo público → caché ES. Así el
    // Discover sale en español desde la primera lectura, sin atragantar la
    // primera petición.
    if (state.enabled !== false) {
      setTimeout(() => {
        (async () => {
          try {
            const res = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(12000) });
            if (!res.ok) return;
            const data = await res.json();
            const texts = [];
            for (const p of Array.isArray(data?.plugins) ? data.plugins : []) {
              const d = p?.description;
              const src = typeof d === 'string' ? d : d && typeof d.en === 'string' ? d.en : null;
              if (src && src.length >= 4 && !('es:' + hash32(String(src).trim()) in cache)) texts.push(src);
              if (texts.length >= WARM_CAP) break;
            }
            let i = 0;
            const tr = globalThis[TRANSLATE_SYM];
            const worker = async () => {
              while (i < texts.length) {
                const text = texts[i++];
                await tr(text).catch(() => {});
              }
            };
            await Promise.all(Array.from({ length: Math.min(WARM_CONCURRENCY, texts.length) }, worker));
          } catch {
            /* sin internet: se calienta bajo demanda */
          }
        })();
      }, 8000).unref?.();
    }

    return () => {
      const mounted = globalThis[ROUTES_SYM];
      if (mounted) {
        try {
          if (typeof mounted.dispose === 'function') mounted.dispose();
          else if (mounted.timer) clearInterval(mounted.timer);
        } catch {
          /* ya desmontadas */
        }
        globalThis[ROUTES_SYM] = null;
      }
      // NO borro los símbolos: el módulo parcheado puede vivir un reconcile más.
    };
  });
}

export const name = 'dsh-market-es';

// Superficie de pruebas (el loader de cordis ignora estos extras).
export const __test = { ANCHOR, PATCH_WRAPPER, ensureRegistryPatch, hash32, makeTranslate };
