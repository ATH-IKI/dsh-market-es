/*
 * dsh-market-es — pestaña «Market en español» para la página Plugins de DSH.
 *
 * Muestra el catálogo comunitario de dshmarket (awesome-dsh-plugin.com) con
 * descripciones traducidas bajo demanda al español, categorías y alertas de
 * seguridad traducidas a mano, búsqueda en español e instalación a un clic
 * a través del instalador oficial (POST /dsh-market/install).
 *
 * Sin dependencias propias: React viene de la tabla de módulos del host.
 */
window.__ModuleLoader__.load({
  id: 'dsh-market-es',
  factory(require) {
    'use strict';

    const React = require('react');
    const h = React.createElement;
    const useState = React.useState;
    const useEffect = React.useEffect;
    const useMemo = React.useMemo;
    const useCallback = React.useCallback;

    const NS = 'dsh-market-es';
    const CATALOG_URL = 'https://awesome-dsh-plugin.com/plugins.json';
    const LS_CACHE = 'dshme.cache.v2';
    const LS_SET = 'dshme.settings.v1';
    const PAGE = 60;
    const ENGINE_LIMIT = 2;

    /* ------------------------------------------------------------------ *
     * Traducciones estáticas (a mano, calidad garantizada)
     * ------------------------------------------------------------------ */

    const CATEGORY_ES = {
      agi: 'Arquitectura AGI',
      ui: 'Interfaz y paneles',
      usage: 'Uso y facturación',
      theme: 'Temas y apariencia',
      model: 'Modelos y proveedores',
      identity: 'Identidad y comunicación',
      session: 'Sesiones y mensajes',
      memory: 'Memoria',
      tools: 'Herramientas',
      wsl: 'WSL e interop. de Windows',
      browser: 'Navegador y web',
      vision: 'Visión y multimodal',
      voice: 'Voz y audio',
      docs: 'Docs y render',
      skill: 'Skills',
      workflow: 'Flujos y automatización',
      git: 'Git y revisión de código',
      notify: 'Notificaciones',
      dev: 'Desarrollo y runtime',
      security: 'Seguridad y permisos',
      remote: 'Remoto y móvil',
      market: 'Mercados de plugins',
      fun: 'Solo por diversión',
    };

    const CAP_ES = {
      'fs-read': 'Lee archivos',
      'fs-write': 'Escribe archivos',
      network: 'Red',
      env: 'Entorno',
      shell: 'Shell',
      credentials: 'Credenciales',
      llm: 'LLM',
      'dynamic-code': 'Código dinámico',
      'host-runtime': 'Runtime del host',
      subagent: 'Subagentes',
    };

    /** Traduce una «red line» del catálogo (patrones fijos + resto crudo). */
    function redlineEs(raw) {
      let m;
      if (!raw) return raw;
      if (raw === 'reads credentials/secrets AND has network access') {
        return 'lee credenciales/secretos y además tiene acceso a la red';
      }
      m = /^runs code at install time \(([\w-]+)\)$/.exec(raw);
      if (m) return 'ejecuta código al instalarse (' + m[1] + ')';
      m = /^uses plaintext http:\/\/ to (.+)$/.exec(raw);
      if (m) return 'usa http:// sin cifrado hacia ' + m[1];
      m = /^uses literal IP (.+) for network access$/.exec(raw);
      if (m) return 'usa la IP literal ' + m[1] + ' para acceder a la red';
      return raw;
    }

    /* ------------------------------------------------------------------ *
     * Cadenas de la interfaz
     * ------------------------------------------------------------------ */

    const DICT = {
      es: {
        'tab.label': 'Market en español',
        tagline: 'El catálogo comunitario, en tu idioma. Las descripciones se traducen automáticamente: revisa siempre el repositorio antes de instalar.',
        'search.placeholder': 'Busca en español: «clima», «traduce», «panel»…',
        'search.aria': 'Buscar plugins',
        'sort.featured': 'Destacados',
        'sort.downloads': 'Más instalados',
        'sort.stars': 'Más estrellas',
        'sort.recent': 'Recientes',
        'sort.az': 'A–Z',
        'sort.label': 'Ordenar',
        'engine.label': 'Traductor',
        'engine.auto': 'Automático',
        'engine.ms': 'Microsoft',
        'engine.gtx': 'Google',
        'engine.mymemory': 'MyMemory',
        'engine.off': 'Apagado (solo inglés)',
        'engine.now': 'Traduciendo con: {0}',
        'autoTrans.label': 'Traducir el Market oficial',
        'autoTrans.title':
          'Traduce automáticamente al español las descripciones del Plugin Market oficial. Puedes desactivarlo aquí mismo.',
        'autoTrans.status': 'Market oficial: {0} en español',
        'autoTrans.short': 'Traductor ES',
        'status.translating': 'Traduciendo…',
        'status.off': 'Traducción apagada: verás el inglés',
        'stale': 'catálogo en segundo plano',
        loading: 'Cargando el catálogo comunitario…',
        loadError: 'No se pudo cargar el catálogo. Revisa tu conexión e inténtalo de nuevo.',
        retry: 'Reintentar',
        loadMore: 'Cargar más',
        showing: 'Mostrando {0} de {1} plugins',
        updated: 'Catálogo actualizado el {0}',
        noResults: 'Sin resultados. Prueba con otra palabra.',
        install: 'Instalar',
        sending: 'Enviando…',
        installSent: '«{0}» enviado a instalación. Sigue el progreso en la pestaña Discover y reinicia DSH al terminar.',
        installFailed: 'No se pudo enviar la instalación ({0}).',
        installPage: 'Se abrió el diálogo de instalación de la página Plugins.',
        repo: 'Código',
        pageLink: 'Ficha',
        npmLink: 'npm',
        copyCmd: 'Copiar comando',
        copied: 'Comando copiado.',
        original: 'Texto original (inglés)',
        redLines: 'Alertas de seguridad',
        capabilities: 'Accesos que necesita',
        added: 'Añadido',
        versionLabel: 'Versión',
        starsLabel: 'estrellas',
        downloadsLabel: 'instalaciones',
        close: 'Cerrar',
        translatedTag: 'Traducida automáticamente',
        needsMarket: 'El botón Instalar usa el instalador oficial de DSH; el progreso se ve en la página Plugins.',
      },
      en: {
        'tab.label': 'Market en español',
        tagline: 'The community catalog in your language. Descriptions are machine-translated: always check the repository before installing.',
        'search.placeholder': 'Search in Spanish: «clima», «traduce», «panel»…',
        'search.aria': 'Search plugins',
        'sort.featured': 'Featured',
        'sort.downloads': 'Most installed',
        'sort.stars': 'Most stars',
        'sort.recent': 'Recent',
        'sort.az': 'A–Z',
        'sort.label': 'Sort',
        'engine.label': 'Translator',
        'engine.auto': 'Automatic',
        'engine.ms': 'Microsoft',
        'engine.gtx': 'Google',
        'engine.mymemory': 'MyMemory',
        'engine.off': 'Off (English only)',
        'engine.now': 'Translating with: {0}',
        'autoTrans.label': 'Translate official Market',
        'autoTrans.title':
          'Automatically translate the official Plugin Market descriptions into Spanish. You can turn it off here.',
        'autoTrans.status': 'Official Market: {0} in Spanish',
        'autoTrans.short': 'Translator ES',
        'status.translating': 'Translating…',
        'status.off': 'Translation off: showing English',
        'stale': 'catalog refreshing',
        loading: 'Loading the community catalog…',
        loadError: 'Could not load the catalog. Check your connection and retry.',
        retry: 'Retry',
        loadMore: 'Load more',
        showing: 'Showing {0} of {1} plugins',
        updated: 'Catalog updated {0}',
        noResults: 'No results. Try another word.',
        install: 'Install',
        sending: 'Sending…',
        installSent: '«{0}» sent to install. Watch progress in the Discover tab and restart DSH when done.',
        installFailed: 'Could not send the install request ({0}).',
        installPage: 'The Plugins page install dialog opened.',
        repo: 'Code',
        pageLink: 'Page',
        npmLink: 'npm',
        copyCmd: 'Copy command',
        copied: 'Command copied.',
        original: 'Original text (English)',
        redLines: 'Security warnings',
        capabilities: 'Accesses it needs',
        added: 'Added',
        versionLabel: 'Version',
        starsLabel: 'stars',
        downloadsLabel: 'installs',
        close: 'Close',
        translatedTag: 'Machine translated',
        needsMarket: 'The Install button uses the official DSH installer; progress shows on the Plugins page.',
      },
    };

    /* ------------------------------------------------------------------ *
     * Utilidades
     * ------------------------------------------------------------------ */

    function sleep(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function loadJson(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    }

    /** FNV-1a de 32 bits, en base 36: clave compacta y determinista. */
    function hash32(s) {
      let hash = 0x811c9dc5;
      for (let i = 0; i < s.length; i++) {
        hash ^= s.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
      return hash.toString(36);
    }

    /** Ancla una ruta en el directorio base de la página (soporta prefijos de proxy). */
    function api(path) {
      return new URL(path.replace(/^\/+/, ''), document.baseURI).pathname;
    }

    function fmt(n) {
      return typeof n === 'number' ? n.toLocaleString('es-MX') : '';
    }

    /** Solo enlaces http/https: el catálogo comunitario no es de fiar. */
    function safeHref(u) {
      return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null;
    }

    /** Trocea texto largo en fragmentos de a lo más `size` cortando en espacios. */
    function chunks(text, size) {
      const out = [];
      let rest = String(text);
      while (rest.length > size) {
        let cut = rest.lastIndexOf(' ', size);
        if (cut < size * 0.5) cut = size;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut).replace(/^\s+/, '');
      }
      if (rest) out.push(rest);
      return out;
    }

    /* ------------------------------------------------------------------ *
     * Preferencias del usuario (persistidas en el navegador)
     * ------------------------------------------------------------------ */

    const settings = Object.assign({ engine: 'auto', sort: 'featured', marketAuto: true }, loadJson(LS_SET, {}));

    /** Traducción ya enlazada; la asigna apply() para que el overlay la use sin props. */
    // Fallback con el diccionario español del módulo: T queda utilizable ANTES
    // de que apply() lo reasigne con el servicio locale del host. (v2.0.2: el
    // pill del Discover se construía con «t» minúscula, inexistente: el
    // ReferenceError lo tragaba el try/catch y la píldora no pintaba jamás.)
    let T = (key, ...args) => {
      let text = (DICT.es && DICT.es[key]) || key;
      args.forEach((arg, i) => {
        text = text.split('{' + i + '}').join(String(arg));
      });
      return text;
    };

    function saveSettings() {
      try {
        localStorage.setItem(LS_SET, JSON.stringify(settings));
      } catch {
        /* sin almacenamiento: seguir en memoria */
      }
    }

    /* ------------------------------------------------------------------ *
     * Caché de traducciones (localStorage, con desalojo por tamaño)
     * ------------------------------------------------------------------ */

    const cache = loadJson(LS_CACHE, null) || {};
    const failedThisSession = new Set();
    let cacheTimer = 0;
    try {
      localStorage.removeItem('dshme.cache.v1'); // formato antiguo sin verificación
    } catch {
      /* da igual */
    }

    function persistCache() {
      if (cacheTimer) return;
      cacheTimer = setTimeout(() => {
        cacheTimer = 0;
        const write = () => localStorage.setItem(LS_CACHE, JSON.stringify(cache));
        try {
          write();
        } catch {
          try {
            const keys = Object.keys(cache);
            for (let i = 0; i < Math.ceil(keys.length / 2); i++) delete cache[keys[i]];
            write();
          } catch {
            /* sin cuota: la caché queda solo en memoria */
          }
        }
      }, 1200);
    }

    function cacheSet(key, value) {
      cache[key] = value;
      persistCache();
    }

    /* Catálogo grande: caché IndexedDB con stale-while-revalidate. */
    function idbOpen() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(NS, 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    function idbGet(key) {
      return idbOpen().then(
        (db) =>
          new Promise((resolve, reject) => {
            const rq = db.transaction('kv', 'readonly').objectStore('kv').get(key);
            rq.onsuccess = () => resolve(rq.result || null);
            rq.onerror = () => reject(rq.error);
          }),
      );
    }

    function idbPut(key, value) {
      return idbOpen().then(
        (db) =>
          new Promise((resolve, reject) => {
            const tx = db.transaction('kv', 'readwrite');
            tx.objectStore('kv').put(value, key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
          }),
      );
    }

    /* ------------------------------------------------------------------ *
     * Motores de traducción (todos gratuitos, sin clave, CORS ✓)
     * ------------------------------------------------------------------ */

    let lastEngine = null;
    const cooldown = {}; // motor -> timestamp hasta el que no reintentar

    const msToken = { value: null, exp: 0 };

    async function getMsToken() {
      if (msToken.value && Date.now() < msToken.exp) return msToken.value;
      const res = await fetch('https://edge.microsoft.com/translate/auth');
      if (!res.ok) throw new Error('ms auth ' + res.status);
      msToken.value = (await res.text()).trim();
      msToken.exp = Date.now() + 8 * 60 * 1000;
      return msToken.value;
    }

    async function trMs(texts, dir) {
      const token = await getMsToken();
      const res = await fetch(
        'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=' + dir + '&textType=plain',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
          body: JSON.stringify(texts.map((text) => ({ Text: text }))),
        },
      );
      if (!res.ok) throw new Error('ms ' + res.status);
      const data = await res.json();
      return data.map((row) => (row.translations && row.translations[0] && row.translations[0].text) || '');
    }

    async function trGtx(text, dir) {
      const url =
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' +
        (dir === 'es' ? 'en' : 'es') +
        '&tl=' + dir + '&dt=t&q=' + encodeURIComponent(text);
      const res = await fetch(url);
      if (!res.ok) throw new Error('gtx ' + res.status);
      const data = await res.json();
      return ((data && data[0]) || []).map((seg) => (seg && seg[0]) || '').join('');
    }

    async function trMyMemory(text, dir) {
      const res = await fetch(
        'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + (dir === 'es' ? 'en|es' : 'es|en'),
      );
      if (!res.ok) throw new Error('mm ' + res.status);
      const data = await res.json();
      if (!data || data.responseStatus !== 200) throw new Error('mm ' + (data && data.responseStatus));
      return data.responseData.translatedText;
    }

    async function runEngine(eng, text, dir) {
      const out = [];
      if (eng === 'ms') {
        for (const part of chunks(text, 900)) out.push((await trMs([part], dir))[0]);
      } else if (eng === 'gtx') {
        for (const part of chunks(text, 4200)) out.push(await trGtx(part, dir));
      } else {
        const parts = chunks(text, 450);
        for (let i = 0; i < parts.length; i++) {
          if (i) await sleep(1500); // cuota generosa pero lenta de MyMemory
          out.push(await trMyMemory(parts[i], dir));
        }
      }
      return out.join(' ').replace(/\s+/g, ' ').trim();
    }

    const ENGINE_ORDER = { auto: ['ms', 'gtx', 'mymemory'], ms: ['ms'], gtx: ['gtx'], mymemory: ['mymemory'] };

    async function translateVia(text, dir) {
      const order = ENGINE_ORDER[settings.engine] || ENGINE_ORDER.auto;
      let error = null;
      let minWait = 0;
      for (const eng of order) {
        const waitMs = Math.max(0, (cooldown[eng] || 0) - Date.now());
        if (waitMs > 0) {
          minWait = minWait ? Math.min(minWait, waitMs) : waitMs;
          continue;
        }
        try {
          const out = await runEngine(eng, text, dir);
          lastEngine = eng;
          return out;
        } catch (e) {
          error = e;
          cooldown[eng] = Date.now() + 60 * 1000;
        }
      }
      if (order.length === 1 && minWait > 0 && minWait < 70000) {
        // Motor forzado en enfriamiento: lo esperamos en vez de fallar.
        await sleep(minWait + 100);
        const eng = order[0];
        delete cooldown[eng];
        try {
          const out = await runEngine(eng, text, dir);
          lastEngine = eng;
          return out;
        } catch (e) {
          error = e;
          cooldown[eng] = Date.now() + 60 * 1000;
        }
      }
      if (!error && minWait > 0) {
        // Nada falló, solo hay enfriamiento: el trabajo se reprograma.
        const err = new Error('all engines cooling');
        err.coolingUntil = Date.now() + minWait;
        throw err;
      }
      throw error || new Error('no engine available');
    }

    /* ------------------------------------------------------------------ *
     * Cola de traducción bajo demanda: dedupe + límite + suscriptores
     * ------------------------------------------------------------------ */

    const subs = new Map(); // clave -> Set(de callbacks)
    const queue = [];
    const queuedKeys = new Set();
    let active = 0;

    function queueSize() {
      return queue.length + active;
    }

    /**
     * Pide la traducción de `text` (dir: 'es' en→es, 'en' es→en).
     * Llama a cb(texto|null) ya desde caché (síncrono) o al terminar.
     * Devuelve unsubscribe.
     */
    function tr(text, dir, cb) {
      const key = dir + ':' + hash32(text);
      const cached = cache[key];
      if (cached && cached.s === text && typeof cached.t === 'string') {
        cb(cached.t);
        return () => {};
      }
      if (failedThisSession.has(key)) {
        cb(null);
        return () => {};
      }
      let set = subs.get(key);
      if (!set) {
        set = new Set();
        subs.set(key, set);
        if (!queuedKeys.has(key)) {
          const wasIdle = queueSize() === 0;
          queuedKeys.add(key);
          queue.push({ key, text, dir });
          pump();
          if (wasIdle) emitStatus();
        }
      }
      set.add(cb);
      return () => {
        set.delete(cb);
        if (set.size === 0) subs.delete(key);
      };
    }

    function notify(key, value) {
      const set = subs.get(key);
      if (set) set.forEach((cb) => cb(value));
    }

    /* Avisos de estado (cola vacía/llena) para pintar «Traduciendo…» sin intervalos. */
    const statusSubs = new Set();
    function emitStatus() {
      statusSubs.forEach((fn) => fn());
    }

    function pump() {
      while (active < ENGINE_LIMIT && queue.length) {
        const job = queue.shift();
        queuedKeys.delete(job.key);
        runJob(job);
      }
    }

    async function runJob(job) {
      active++;
      try {
        const out = await translateVia(job.text, job.dir);
        cacheSet(job.key, { s: job.text, t: out });
        notify(job.key, out);
      } catch (e) {
        if (e && e.coolingUntil) {
          // Solo enfriamiento: reprogramar al vencer, sin marcar fracaso.
          const wait = Math.max(300, e.coolingUntil - Date.now() + 100);
          setTimeout(() => {
            const c = cache[job.key];
            if (!queuedKeys.has(job.key) && !failedThisSession.has(job.key) && !(c && c.s === job.text)) {
              queuedKeys.add(job.key);
              queue.push(job);
              pump();
            }
          }, wait);
        } else {
          failedThisSession.add(job.key);
          notify(job.key, null);
        }
      } finally {
        active--;
        if (queueSize() === 0) emitStatus();
        setTimeout(pump, 150);
      }
    }

    /* ------------------------------------------------------------------ *
     * Almacén mínimo para modal y toasts (viven en shell.overlay)
     * ------------------------------------------------------------------ */

    const store = { selected: null, toasts: [] };
    const storeSubs = new Set();
    let toastSeq = 0;

    function emitStore() {
      storeSubs.forEach((fn) => fn());
    }

    function useStore() {
      const [, force] = useState(0);
      useEffect(() => {
        const fn = () => force((x) => x + 1);
        storeSubs.add(fn);
        return () => storeSubs.delete(fn);
      }, []);
      return store;
    }

    function pushToast(msg, kind) {
      const id = ++toastSeq;
      store.toasts = store.toasts.concat([{ id, msg, kind: kind || '' }]);
      emitStore();
      setTimeout(() => {
        store.toasts = store.toasts.filter((toast) => toast.id !== id);
        emitStore();
      }, 7000);
    }

    async function installPlugin(plugin, t) {
      // Ruta primaria: el mismo POST que usa la pestaña Discover de dshmarket.
      try {
        const res = await fetch(api('dsh-market/install'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: plugin.url }),
        });
        let body = '';
        try {
          body = await res.text();
        } catch {
          /* sin cuerpo */
        }
        if (res.ok) {
          pushToast(t('installSent', plugin.name), 'ok');
          return;
        }
        // Sin ruta (dshmarket ausente): plan B con el diálogo oficial de la página.
        if ((res.status === 404 || res.status === 405) && pageInstallFn) {
          installViaPage(plugin, t);
          return;
        }
        pushToast(t('installFailed', res.status + (body ? ' · ' + body.slice(0, 140) : '')), 'err');
      } catch (e) {
        if (pageInstallFn) {
          installViaPage(plugin, t);
          return;
        }
        pushToast(t('installFailed', (e && e.message) || String(e)), 'err');
      }
    }

    /** Propietario de plugins.tab pasa `install` a cada pestaña; lo guarda el componente raíz. */
    let pageInstallFn = null;

    function specOf(plugin) {
      const m = typeof plugin.install === 'string' ? /\badd\s+(\S+)/.exec(plugin.install) : null;
      return m ? m[1] : plugin.url || plugin.npm || '';
    }

    function installViaPage(plugin, t) {
      try {
        pageInstallFn({ spec: specOf(plugin), name: plugin.name, version: plugin.version });
        pushToast(t('installPage'), 'ok');
      } catch (e) {
        pushToast(t('installFailed', (e && e.message) || String(e)), 'err');
      }
    }

    function MarketEsTab({ t, install }) {
      useEffect(() => {
        pageInstallFn = typeof install === 'function' ? install : null;
        return () => {
          if (pageInstallFn === install) pageInstallFn = null;
        };
      }, [install]);
      return h(App, { t });
    }

    async function copyText(text, t) {
      try {
        await navigator.clipboard.writeText(text);
        pushToast(t('copied'), 'ok');
      } catch {
        pushToast(t('installFailed', 'clipboard'), 'err');
      }
    }

    /* ------------------------------------------------------------------ *
     * Estilos (variables del tema: claro/oscuro heredados)
     * ------------------------------------------------------------------ */

    const token = (name, fallback) => 'var(' + name + ', ' + fallback + ')';
    const C = {
      bg: token('--dsw-alias-bg-base', '#101014'),
      card: token('--dsw-alias-bg-layer-1', '#1a1a20'),
      chip: token('--dsw-alias-bg-layer-2', '#232329'),
      text: token('--dsw-alias-label-primary', '#e8e8ea'),
      dim: token('--dsw-alias-label-secondary', '#9a9aa4'),
      border: token('--dsw-alias-border-l1', '#2e2e36'),
      border2: token('--dsw-alias-border-l2', '#45454f'),
      accent: token('--dsw-alias-brand-primary', '#4f8cc9'),
      warn: token('--dsw-alias-state-warn-primary', '#c9863f'),
      danger: token('--dsw-alias-state-error-primary', '#c95f5f'),
      ok: token('--dsw-alias-state-success-primary', '#5fb37a'),
    };

    const S = {
      page: { padding: '16px 18px 32px', color: C.text, fontSize: 13, lineHeight: 1.5 },
      toolbar: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 },
      input: {
        flex: '1 1 240px', minWidth: 180, padding: '7px 10px', borderRadius: 8,
        border: '1px solid ' + C.border, background: C.chip, color: C.text, fontSize: 13,
      },
      select: { padding: '6px 8px', borderRadius: 8, border: '1px solid ' + C.border, background: C.chip, color: C.text, fontSize: 12 },
      iconBtn: { padding: '6px 10px', borderRadius: 8, border: '1px solid ' + C.border, background: C.chip, color: C.dim, cursor: 'pointer', fontSize: 13 },
      status: { color: C.dim, fontSize: 11, margin: '2px 0 12px' },
      grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(272px, 1fr))', gap: 12 },
      card: {
        display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 10,
        border: '1px solid ' + C.border, background: C.card, cursor: 'pointer', minWidth: 0,
      },
      cardHead: { display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 },
      avatar: { width: 36, height: 36, borderRadius: 8, objectFit: 'cover', flexShrink: 0, background: C.chip },
      avatarText: {
        width: 36, height: 36, borderRadius: 8, flexShrink: 0, background: C.chip, color: C.dim,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 15,
      },
      name: { fontWeight: 600, fontSize: 13, fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      owner: { color: C.dim, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      desc: {
        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        fontSize: 12, color: C.text, minHeight: 48,
      },
      chips: { display: 'flex', flexWrap: 'wrap', gap: 4 },
      chip: { padding: '1px 7px', borderRadius: 999, background: C.chip, color: C.dim, fontSize: 10, border: '1px solid ' + C.border },
      chipWarn: { padding: '1px 7px', borderRadius: 999, background: C.chip, color: C.warn, fontSize: 10, border: '1px solid ' + C.border },
      foot: { display: 'flex', gap: 10, alignItems: 'center', color: C.dim, fontSize: 11, marginTop: 'auto' },
      btn: { marginLeft: 'auto', padding: '4px 12px', borderRadius: 8, border: '1px solid ' + C.border2, background: C.chip, color: C.text, cursor: 'pointer', fontSize: 12 },
      btnPrimary: { marginLeft: 'auto', padding: '4px 12px', borderRadius: 8, border: '1px solid ' + C.accent, background: 'transparent', color: C.accent, cursor: 'pointer', fontSize: 12, fontWeight: 600 },
      link: { color: C.accent, textDecoration: 'none', fontSize: 11 },
      modal: {
        position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18,
      },
      modalBox: {
        width: '100%', maxWidth: 660, maxHeight: '85vh', overflowY: 'auto', padding: 20, borderRadius: 12,
        border: '1px solid ' + C.border2, background: C.card, color: C.text, fontSize: 13,
      },
      toasts: { position: 'fixed', left: 0, right: 0, bottom: 18, zIndex: 2001, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, pointerEvents: 'none' },
      toast: { padding: '8px 14px', borderRadius: 10, background: C.chip, border: '1px solid ' + C.border2, color: C.text, fontSize: 12, maxWidth: 'min(560px, 92vw)' },
      centered: { padding: '48px 12px', textAlign: 'center', color: C.dim },
    };

    /* ------------------------------------------------------------------ *
     * Componentes
     * ------------------------------------------------------------------ */

    function Avatar({ plugin }) {
      const src = plugin.icon || (plugin.owner ? 'https://github.com/' + encodeURIComponent(plugin.owner) + '.png?size=64' : '');
      const [broken, setBroken] = useState(false);
      if (!src || broken) {
        return h('div', { style: S.avatarText, 'aria-hidden': true }, (plugin.name || '?').slice(0, 1).toUpperCase());
      }
      return h('img', { style: S.avatar, src, alt: '', loading: 'lazy', onError: () => setBroken(true) });
    }

    function Chips({ plugin }) {
      const redlines = Array.isArray(plugin.capabilityRedLines) ? plugin.capabilityRedLines : [];
      const caps = Array.isArray(plugin.capabilities) ? plugin.capabilities : [];
      if (!redlines.length && !caps.length) return null;
      return h(
        'div',
        { style: S.chips },
        redlines.length
          ? h('span', { style: S.chipWarn, title: redlines.map(redlineEs).join('\n') }, '⚠ ' + redlines.length)
          : null,
        caps.map((cap) =>
          h('span', { key: cap, style: S.chip, title: cap }, CAP_ES[cap] || cap),
        ),
      );
    }

    function descEs(plugin) {
      const en = plugin.description && (plugin.description.en || plugin.description.zh);
      return typeof en === 'string' ? en : '';
    }

    /** Estado de descripción traducida de una tarjeta/ficha: ES si hay caché/traducción, si no EN. */
    function useTranslation(text, tick) {
      // Estado versionado por texto fuente: nunca pinta la traducción de otro plugin.
      const [state, setState] = useState({ src: null, text: '', tr: false });
      useEffect(() => {
        if (!text || settings.engine === 'off') return undefined;
        return tr(text, 'es', (v) => setState({ src: text, text: v || text, tr: !!v }));
      }, [text, tick]);
      if (!text || settings.engine === 'off') return { text, tr: false };
      if (state.src !== text) {
        const cached = cache['es:' + hash32(text)];
        return cached && cached.s === text && typeof cached.t === 'string'
          ? { text: cached.t, tr: true }
          : { text, tr: false };
      }
      return state;
    }

    function InstallButton({ plugin, t, primary }) {
      const [phase, setPhase] = useState('idle');
      return h(
        'button',
        {
          style: primary ? S.btnPrimary : S.btn,
          disabled: phase === 'busy',
          onClick: (event) => {
            event.stopPropagation();
            if (phase === 'busy') return;
            setPhase('busy');
            installPlugin(plugin, t).finally(() => setPhase('idle'));
          },
        },
        phase === 'busy' ? t('sending') : t('install'),
      );
    }

    function Card({ plugin, t, tick, onOpen }) {
      const original = descEs(plugin);
      const view = useTranslation(original, tick);
      const cat = plugin.category;
      const catLabel = CATEGORY_ES[cat] || (typeof cat === 'string' ? cat : '');
      return h(
        'div',
        {
          style: S.card,
          onClick: () => onOpen(plugin),
          role: 'button',
          tabIndex: 0,
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onOpen(plugin);
            }
          },
        },
        h(
          'div',
          { style: S.cardHead },
          h(Avatar, { plugin }),
          h(
            'div',
            { style: { minWidth: 0 } },
            h('div', { style: S.name, title: plugin.name }, plugin.name),
            h('div', { style: S.owner, title: plugin.owner }, plugin.owner),
          ),
        ),
        catLabel ? h('div', { style: S.chips }, h('span', { style: S.chip }, catLabel)) : null,
        h(
          'div',
          { style: S.desc, title: view.tr ? t('translatedTag') : undefined },
          view.text,
        ),
        h(Chips, { plugin }),
        h(
          'div',
          { style: S.foot },
          typeof plugin.stars === 'number' ? h('span', { title: t('starsLabel') }, '★ ' + fmt(plugin.stars)) : null,
          typeof plugin.downloads === 'number' ? h('span', { title: t('downloadsLabel') }, '↓ ' + fmt(plugin.downloads)) : null,
          h(InstallButton, { plugin, t }),
        ),
      );
    }

    /** Enlace exterior: solo http/https; si el dato es inválido, texto normal. */
    function ExtLink({ href, label }) {
      const safe = safeHref(href);
      if (!safe) return h('span', { style: { color: C.dim, fontSize: 11 } }, label);
      return h('a', { style: S.link, href: safe, target: '_blank', rel: 'noreferrer' }, label + ' ↗');
    }

    function Modal({ t }) {
      const st = useStore();
      const plugin = st.selected;
      const original = plugin ? descEs(plugin) : '';
      // Si la traducción llega con la ficha abierta, se pinta sola.
      const view = useTranslation(original, 0);
      const closeRef = React.useRef(null);
      // El foco entra al abrir y vuelve a su origen al cerrar.
      useEffect(() => {
        if (!plugin) return undefined;
        const prev = document.activeElement;
        if (closeRef.current) closeRef.current.focus();
        return () => {
          if (prev && typeof prev.focus === 'function') prev.focus();
        };
      }, [plugin]);
      useEffect(() => {
        if (!plugin) return undefined;
        const onKey = (event) => {
          if (event.key === 'Escape') {
            store.selected = null;
            emitStore();
          }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [plugin]);
      if (!plugin) return null;
      const catLabel = CATEGORY_ES[plugin.category] || plugin.category || '';
      const redlines = Array.isArray(plugin.capabilityRedLines) ? plugin.capabilityRedLines : [];
      const caps = Array.isArray(plugin.capabilities) ? plugin.capabilities : [];
      return h(
        'div',
        { style: S.modal, onClick: () => { store.selected = null; emitStore(); } },
        h(
          'div',
          {
            style: S.modalBox,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': plugin.name,
            onClick: (event) => event.stopPropagation(),
          },
          h(
            'div',
            { style: { display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 } },
            h(Avatar, { plugin }),
            h(
              'div',
              { style: { minWidth: 0, flex: 1 } },
              h('div', { style: { fontWeight: 700, fontFamily: 'ui-monospace, Consolas, monospace' } }, plugin.name),
              h('div', { style: { color: C.dim, fontSize: 12 } }, [plugin.owner, catLabel].filter(Boolean).join(' · ')),
            ),
            h('button', { ref: closeRef, style: S.iconBtn, onClick: () => { store.selected = null; emitStore(); }, 'aria-label': t('close') }, '✕'),
          ),
          h('p', { style: { margin: '0 0 6px', whiteSpace: 'pre-wrap' }, title: view.tr ? t('translatedTag') : undefined }, view.text),
          view.tr
            ? h(
                'details',
                { style: { margin: '6px 0 14px', color: C.dim } },
                h('summary', { style: { cursor: 'pointer', fontSize: 12 } }, t('original')),
                h('p', { style: { whiteSpace: 'pre-wrap', fontSize: 12 } }, original),
              )
            : h('div', { style: { height: 8 } }),
          redlines.length
            ? h(
                'div',
                { style: { marginBottom: 12 } },
                h('div', { style: { color: C.warn, fontWeight: 600, fontSize: 12, marginBottom: 4 } }, '⚠ ' + t('redLines')),
                h(
                  'ul',
                  { style: { margin: 0, paddingLeft: 18, fontSize: 12, color: C.text } },
                  redlines.map((raw, i) => h('li', { key: i }, redlineEs(raw))),
                ),
              )
            : null,
          caps.length
            ? h(
                'div',
                { style: { marginBottom: 12 } },
                h('div', { style: { color: C.dim, fontWeight: 600, fontSize: 12, marginBottom: 4 } }, t('capabilities')),
                h(
                  'div',
                  { style: S.chips },
                  caps.map((cap) => h('span', { key: cap, style: S.chip, title: cap }, CAP_ES[cap] || cap)),
                ),
              )
            : null,
          h(
            'div',
            { style: { color: C.dim, fontSize: 11, marginBottom: 14 } },
            [
              plugin.version ? t('versionLabel') + ': ' + plugin.version : null,
              typeof plugin.stars === 'number' ? '★ ' + fmt(plugin.stars) : null,
              typeof plugin.downloads === 'number' ? '↓ ' + fmt(plugin.downloads) : null,
              plugin.added ? t('added') + ': ' + plugin.added : null,
            ]
              .filter(Boolean)
              .join('  ·  '),
          ),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' } },
            h(ExtLink, { href: plugin.url, label: t('repo') }),
            plugin.page ? h(ExtLink, { href: plugin.page, label: t('pageLink') }) : null,
            plugin.npm ? h(ExtLink, { href: 'https://www.npmjs.com/package/' + encodeURIComponent(plugin.npm), label: t('npmLink') }) : null,
            h(
              'button',
              { style: S.btn, onClick: () => copyText(plugin.install || 'dsh plugin --profile web add ' + plugin.url, t) },
              t('copyCmd'),
            ),
            h(InstallButton, { plugin, t, primary: true }),
          ),
        ),
      );
    }

    function Toasts() {
      const st = useStore();
      if (!st.toasts.length) return null;
      return h(
        'div',
        { style: S.toasts, 'aria-live': 'polite' },
        st.toasts.map((toast) =>
          h(
            'div',
            {
              key: toast.id,
              role: toast.kind === 'err' ? 'alert' : 'status',
              style: Object.assign({}, S.toast, toast.kind === 'err' ? { borderColor: C.danger } : toast.kind === 'ok' ? { borderColor: C.ok } : {}),
            },
            toast.msg,
          ),
        ),
      );
    }

    function Overlay() {
      const [, setTick] = useState(0);
      useEffect(() => {
        const fn = () => setTick((x) => x + 1);
        storeSubs.add(fn);
        return () => storeSubs.delete(fn);
      }, []);
      return h(React.Fragment, null, h(Modal, { t: T }), h(Toasts, null));
    }

    function App({ t }) {
      const [phase, setPhase] = useState('loading');
      const [plugins, setPlugins] = useState([]);
      const [cats, setCats] = useState({});
      const [updated, setUpdated] = useState('');
      const [stale, setStale] = useState(false);
      const [reload, setReload] = useState(0);
      const [query, setQuery] = useState('');
      const [qEn, setQEn] = useState('');
      const [sort, setSort] = useState(settings.sort || 'featured');
      const [shown, setShown] = useState(PAGE);
      const [statusTick, setStatusTick] = useState(0); // re-pinta la línea de estado
      const [engineTick, setEngineTick] = useState(0); // re-suscribe tarjetas al cambiar motor

      useEffect(() => {
        let alive = true;
        const applyCatalog = (data, fresh) => {
          if (!alive) return;
          setPlugins(data.plugins);
          setCats(data.categories && typeof data.categories === 'object' ? data.categories : {});
          setUpdated(String(data.updated || ''));
          setStale(!fresh);
          setPhase('ready');
        };
        (async () => {
          // Primero lo guardado (instantáneo); la red detrás si ya no está fresco.
          let fromCache = false;
          try {
            const saved = await idbGet('catalog');
            if (saved && saved.data && Array.isArray(saved.data.plugins)) {
              const age = Date.now() - Number(saved.at || 0);
              applyCatalog(saved.data, age < 12 * 3600e3);
              fromCache = true;
              if (age < 10 * 60e3) return; // recién: ni hace falta revalidar
            }
          } catch {
            /* sin IndexedDB: directo a la red */
          }
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 60000);
          try {
            const res = await fetch(CATALOG_URL, { signal: ctrl.signal });
            if (!res.ok) throw new Error('http ' + res.status);
            const data = await res.json();
            if (!data || !Array.isArray(data.plugins)) throw new Error('shape');
            applyCatalog(data, true);
            idbPut('catalog', { at: Date.now(), data }).catch(() => {});
          } catch {
            if (!fromCache && alive) setPhase('error');
          } finally {
            clearTimeout(timer);
          }
        })();
        return () => {
          alive = false;
        };
      }, [reload]);

      useEffect(() => {
        const fn = () => setStatusTick((x) => x + 1);
        statusSubs.add(fn);
        return () => statusSubs.delete(fn);
      }, []);

      useEffect(() => {
        const q = query.trim().toLowerCase();
        if (q.length < 2 || settings.engine === 'off') {
          setQEn('');
          return undefined;
        }
        let on = true;
        let off = null;
        const timer = setTimeout(() => {
          off = tr(q, 'en', (v) => {
            if (on) setQEn(String(v || '').toLowerCase());
          });
        }, 350);
        return () => {
          on = false;
          clearTimeout(timer);
          if (off) off();
        };
      }, [query]);

      useEffect(() => {
        setShown(PAGE);
      }, [query, sort]);

      const filtered = useMemo(() => {
        let list = plugins;
        const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (tokens.length) {
          const qTokens = qEn ? qEn.split(/\s+/).filter(Boolean) : [];
          list = list.filter((p) => {
            const en = descEs(p);
            const cached = en ? cache['es:' + hash32(en)] : undefined;
            const hay = [
              p.name,
              p.owner,
              CATEGORY_ES[p.category],
              (cats[p.category] && cats[p.category].en) || '',
              en,
              cached && cached.s === en && typeof cached.t === 'string' ? cached.t : '',
            ]
              .filter(Boolean)
              .join(' \u0001 ')
              .toLowerCase();
            const rawOk = tokens.every((tok) => hay.includes(tok));
            const qOk = qTokens.length > 0 && qTokens.every((tok) => hay.includes(tok));
            return rawOk || qOk;
          });
        }
        const sorted = list.slice();
        const cmp = {
          featured: (a, b) => (b.downloads || 0) - (a.downloads || 0) || (b.stars || 0) - (a.stars || 0),
          downloads: (a, b) => (b.downloads || 0) - (a.downloads || 0) || (b.stars || 0) - (a.stars || 0),
          stars: (a, b) => (b.stars || 0) - (a.stars || 0),
          recent: (a, b) => String(b.added || '').localeCompare(String(a.added || '')),
          az: (a, b) => String(a.name || '').localeCompare(String(b.name || '')),
        }[sort];
        return cmp ? sorted.sort(cmp) : sorted;
      }, [plugins, cats, query, qEn, sort]);

      const open = useCallback((plugin) => {
        store.selected = plugin;
        emitStore();
      }, []);

      const engineOptions = ['auto', 'ms', 'gtx', 'mymemory', 'off'];

      return h(
        'div',
        { style: S.page },
        h('div', { style: { color: C.dim, fontSize: 12, marginBottom: 10 } }, t('tagline')),
        h(
          'div',
          { style: S.toolbar },
          h('input', {
            style: S.input,
            placeholder: t('search.placeholder'),
            'aria-label': t('search.aria'),
            value: query,
            onChange: (event) => setQuery(event.target.value),
          }),
          h(
            'label',
            { style: { display: 'flex', gap: 6, alignItems: 'center', color: C.dim, fontSize: 12 } },
            t('sort.label') + ':',
            h(
              'select',
              {
                style: S.select,
                value: sort,
                onChange: (event) => {
                  setSort(event.target.value);
                  settings.sort = event.target.value;
                  saveSettings();
                },
              },
              ['featured', 'downloads', 'stars', 'recent', 'az'].map((key) =>
                h('option', { key, value: key }, t('sort.' + key)),
              ),
            ),
          ),
          h(
            'label',
            { style: { display: 'flex', gap: 6, alignItems: 'center', color: C.dim, fontSize: 12 } },
            t('engine.label') + ':',
            h(
              'select',
              {
                style: S.select,
                value: settings.engine,
                onChange: (event) => {
                  settings.engine = event.target.value;
                  saveSettings();
                  setEngineTick((x) => x + 1);
                },
              },
              engineOptions.map((key) => h('option', { key, value: key }, t('engine.' + key))),
            ),
          ),
          h(
            'label',
              { style: { display: 'flex', gap: 6, alignItems: 'center', color: C.dim, fontSize: 12, cursor: 'pointer' }, title: T('autoTrans.title') },
            h('input', {
              type: 'checkbox',
              checked: settings.marketAuto !== false,
              onChange: (event) => {
                settings.marketAuto = event.target.checked;
                saveSettings();
                setEngineTick((x) => x + 1);
              },
            }),
            t('autoTrans.label'),
          ),
          h(
            'button',
            { style: S.iconBtn, onClick: () => setReload((x) => x + 1), title: t('retry') },
            '↻',
          ),
        ),
        h(
          'div',
          { style: S.status },
          phase === 'ready'
            ? [
                t('showing', fmt(Math.min(shown, filtered.length)), fmt(filtered.length)),
                updated ? t('updated', updated) : '',
                stale ? t('stale') : '',
                settings.engine === 'off'
                  ? t('status.off')
                  : queueSize() > 0
                    ? t('status.translating')
                    : lastEngine
                      ? t('engine.now', t('engine.' + lastEngine))
                      : '',
                settings.marketAuto !== false && settings.engine !== 'off' && autoTransCount > 0
                  ? t('autoTrans.status', autoTransCount)
                  : '',
              ]
                .filter(Boolean)
                .join('  ·  ')
            : '',
        ),
        phase === 'loading'
          ? h('div', { style: S.centered }, t('loading'))
          : phase === 'error'
            ? h(
                'div',
                { style: S.centered },
                h('div', null, t('loadError')),
                h('div', { style: { marginTop: 12 } }, h('button', { style: S.btnPrimary, onClick: () => setReload((x) => x + 1) }, t('retry'))),
              )
            : filtered.length === 0
              ? h('div', { style: S.centered }, t('noResults'))
              : h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { style: S.grid },
                    filtered.slice(0, shown).map((plugin) =>
                      h(Card, { key: plugin.owner + '/' + plugin.name, plugin, t, tick: engineTick, onOpen: open }),
                    ),
                  ),
                  shown < filtered.length
                    ? h(
                        'div',
                        { style: { textAlign: 'center', marginTop: 18 } },
                        h('button', { style: S.btnPrimary, onClick: () => setShown((n) => n + PAGE) }, t('loadMore')),
                      )
                    : null,
                  h('div', { style: { color: C.dim, fontSize: 11, marginTop: 22 } }, t('needsMarket')),
                ),
      );
    }

    /* Icono propio para la entrada de la barra lateral (globo terráqueo). */
    function PanelIcon({ size }) {
      const s = size || 16;
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          style: { display: 'block' },
          'aria-hidden': true,
        },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M3 12h18' }),
        h('path', { d: 'M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9z' }),
      );
    }

    /* ------------------------------------------------------------------ *
     * Traducción automática del Plugin Market oficial
     *
     * El panel oficial pide el catálogo con fetch() al enrutador local
     * /dsh-market/registry y muestra `description[lang] || description.en`.
     * Con la app en español su primera búsqueda es `description.es`… campo
     * que el catálogo no trae. Interceptamos esa respuesta y se lo
     * inyectamos traducido: el oficial lo elige solo, como fue diseñado.
     * El inglés original queda intacto y cualquier fallo devuelve la
     * respuesta sin tocar. Interruptor en la barra de herramientas.
     * ------------------------------------------------------------------ */

    const AUTO_RE = /\/dsh-market\/registry\b/;
    const AUTO_CAP = 250; // máximo de descripciones nuevas por respuesta
    let autoTransCount = 0; // entradas servidas en español (para el estado)

    async function autoTranslateCatalog(data) {
      const holders = new Map(); // clave -> { base, descs: [objeto description] }
      const todo = new Set(); // textos esperando traducción
      let changed = 0;
      const visit = (node, depth) => {
        if (!node || typeof node !== 'object' || depth > 6) return;
        if (Array.isArray(node)) {
          for (const item of node) visit(item, depth + 1);
          return;
        }
        const desc = node.description;
        if (desc && typeof desc === 'object' && !Array.isArray(desc)) {
          if (typeof desc.es === 'string') return; // ya venía o ya la pusimos
          const base =
            typeof desc.en === 'string' && desc.en.length >= 10
              ? desc.en
              : typeof desc.zh === 'string' && desc.zh.length >= 10
                ? desc.zh
                : null;
          if (base && holders.size + todo.size < AUTO_CAP) {
            const key = 'es:' + hash32(base);
            if (typeof cache[key] === 'string') {
              desc.es = cache[key];
              desc.en = cache[key]; // el market oficial fuerza lang="en": sin esto jamás muestra el español
              changed++;
            } else {
              todo.add(base);
              const slot = holders.get(key);
              if (slot) slot.descs.push(desc);
              else holders.set(key, { base, descs: [desc] });
            }
          }
          return;
        }
        for (const k in node) {
          const v = node[k];
          if (v && typeof v === 'object') visit(v, depth + 1);
        }
      };
      visit(data, 0);

      if (todo.size) {
        const texts = [...todo];
        const done = {}; // texto -> traducción
        const order = ENGINE_ORDER[settings.engine] || ENGINE_ORDER.auto;
        if (order.includes('ms') && (cooldown.ms || 0) <= Date.now()) {
          try {
            for (let i = 0; i < texts.length; i += 50) {
              const part = texts.slice(i, i + 50);
              const outs = await trMs(part, 'es'); // ¡lote! 50 textos por petición
              part.forEach((tx, j) => {
                const tr = (outs[j] || '').trim();
                if (tr && tr !== tx) {
                  done[tx] = tr;
                  cacheSet('es:' + hash32(tx), tr);
                }
              });
            }
          } catch {
            cooldown.ms = Date.now() + 60 * 1000;
          }
        }
        const missing = texts.filter((tx) => !done[tx]);
        if (missing.length && order.includes('gtx') && (cooldown.gtx || 0) <= Date.now()) {
          // Google de reserva, en paralelo moderado, solo lo que faltó.
          for (let i = 0; i < missing.length; i += 3) {
            const group = missing.slice(i, i + 3);
            const outs = await Promise.all(group.map((tx) => trGtx(tx, 'es').catch(() => '')));
            group.forEach((tx, j) => {
              const tr = (outs[j] || '').trim();
              if (tr && tr !== tx) {
                done[tx] = tr;
                cacheSet('es:' + hash32(tx), tr);
              }
            });
          }
        }
        for (const { base, descs } of holders.values()) {
          const tr = done[base];
          if (tr) {
            for (const desc of descs) {
              desc.es = tr;
              desc.en = tr; // idem: el oficial lee .en aunque la app esté en español
              changed++;
            }
          }
        }
      }
      return changed;
    }

    // (v2.0.0) El envoltorio de window.fetch que vivía aquí queda retirado: la
    // traducción ahora la hace el SERVIDOR. El host dsh-market-es parcha
    // loadRegistry() dentro de dshmarket y el catálogo oficial ya sale en
    // español por HTTP para desktop y web por igual (medimos que desktop ni
    // siquiera pasa por window.fetch). Envolver fetch aquí solo re-traducía
    // textos que ya venían en español. El interruptor «Traductor ES» ahora
    // manda su estado al servidor por POST /dsh-market-es/settings.

    /* ------------------------------------------------------------------ *
     * Interruptor «Traductor ES» junto al de «AI search» del Discover
     * oficial. No hay slot del market ahí, así que se inyecta en el DOM
     * usando las clases del propio módulo CSS del market (prefijo hash +
     * «aiGroup/aiLabel/switch/switchKnob»): idéntico look, tema incluido.
     * ------------------------------------------------------------------ */

    let esToggleTimer = 0;

    /* Desde v2.0.0 el interruptor NO traduce nada: quien traduce es el host
     * (parche server-side sobre loadRegistry). El click avisa al servidor por
     * /dsh-market-es/settings, y al abrir la app se lee el estado real del
     * servidor una vez — él es la verdad, porque es quien obedece. */
    function pushEsState() {
      try {
        fetch(api('dsh-market-es/settings'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: settings.marketAuto !== false }),
        }).catch(() => {});
      } catch {
        /* sin host a la escucha: el interruptor al menos pinta el estado local */
      }
    }

    let esPulled = false;
    function pullEsState() {
      if (esPulled) return;
      esPulled = true;
      try {
        fetch(api('dsh-market-es/settings'), { headers: { accept: 'application/json' } })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!data || typeof data.enabled !== 'boolean') return;
            if (settings.marketAuto === data.enabled) return;
            settings.marketAuto = data.enabled; // el servidor manda: es quien traduce
            saveSettings();
            const node = document.querySelector('[data-dshme-es-toggle]');
            if (node) {
              node.remove(); // y que el observador lo reconstruya con el estado nuevo
              injectEsToggle();
            }
          })
          .catch(() => {});
      } catch {
        /* GET no disponible: se queda con el valor local */
      }
    }

    function buildEsToggle(aiGroup) {
      let first = '';
      for (const c of aiGroup.classList) {
        if (c.includes('aiGroup')) {
          first = c;
          break;
        }
      }
      const at = first.indexOf('aiGroup');
      if (!first || at < 0) return null;
      const p = first.slice(0, at); // prefijo del módulo CSS, p. ej. «nUhMVa_»
      const wrap = document.createElement('span');
      wrap.className = p + 'aiGroup';
      // .aiGroup es position:absolute con right:8px: si copio la clase tal cual,
      // la píldora monta ENCIMA del grupo de «AI search». El right propio se
      // calcula del ancho real de ese grupo (con fallback si está oculto).
      const gWidth = aiGroup.offsetWidth;
      wrap.style.right = (gWidth > 8 ? gWidth + 16 : 96) + 'px';
      wrap.setAttribute('data-dshme-es-toggle', 'true');
      wrap.title = T('autoTrans.title');
      wrap.addEventListener('mousedown', (event) => event.preventDefault());
      const lab = document.createElement('span');
      lab.className = p + 'aiLabel';
      lab.textContent = T('autoTrans.short');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'switch');
      button.setAttribute('aria-label', T('autoTrans.title'));
      const paint = () => {
        const on = settings.marketAuto !== false;
        button.setAttribute('aria-checked', String(on));
        button.className = on ? p + 'switch ' + p + 'switchOn' : p + 'switch';
      };
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        settings.marketAuto = settings.marketAuto === false; // era false → true
        saveSettings();
        paint();
        pushEsState(); // y que el servidor obedezca desde la siguiente lectura
      });
      const knob = document.createElement('span');
      knob.className = p + 'switchKnob';
      button.appendChild(knob);
      paint();
      wrap.append(lab, button);
      return wrap;
    }

    function injectEsToggle() {
      try {
        // primer aiGroup VISIBLE que NO sea nuestra propia píldora (hay
        // ocultos en otras pestañas del panel, y nuestra píldora también usa
        // la clase aiGroup)
        const groups = document.querySelectorAll('[class*="aiGroup"]');
        let group = null;
        for (const g of groups) {
          if (g.offsetParent !== null && !g.hasAttribute('data-dshme-es-toggle')) {
            group = g;
            break;
          }
        }
        if (!group) group = groups[0] || null;
        const existing = document.querySelector('[data-dshme-es-toggle]');
        if (existing) {
          // ya existe: solo se le recalcula el desplazamiento (la longitud de
          // «AI search» cambia con el idioma de la app)
          if (group && group.offsetWidth > 8) existing.style.right = (group.offsetWidth + 16) + 'px';
          return;
        }
        if (!group || !group.parentNode) return;
        const node = buildEsToggle(group);
        if (node) group.parentNode.insertBefore(node, group.nextSibling);
      } catch {
        /* sin Discover visible: nada que hacer de momento */
      }
    }

    /* Prioridad de traducción: la caché del servidor se llena en orden de
     * catálogo, pero la rejilla se ordena por popularidad — sin avisar, las
     * tarjetas visibles son las últimas en traducirse (la sensación de «estuvo
     * en español y se quitó»). El cliente manda los ~16 nombres que hay en
     * pantalla y el servidor los atiende primero. Es lo mejor posible con
     * heurística de DOM: si algo falla no pasa nada (la cola normal responde). */
    let prioTimer = 0;
    let prioLast = '';
    let prioSent = 0;
    function visiblePluginNames() {
      const names = [];
      const buttons = Array.from(document.querySelectorAll('button')).filter(
        (b) => /^(Install|Instalar)$/.test((b.textContent || '').trim()) && b.offsetParent !== null,
      );
      for (const b of buttons) {
        let card = null;
        for (let el = b.parentElement, i = 0; el && i < 6; i++, el = el.parentElement) {
          if (/card/i.test(typeof el.className === 'string' ? el.className : '')) {
            card = el;
            break;
          }
        }
        const scope = card || b.parentElement?.parentElement || b.parentElement;
        if (!scope) continue;
        const titleEl = scope.querySelector('h3, h4, [class*="title"], [class*="name"], strong');
        const raw = ((titleEl && titleEl.textContent) || scope.textContent || '').trim();
        const name = raw.split('\n')[0].trim().slice(0, 64);
        if (name.length >= 3) names.push(name);
        if (names.length >= 16) break;
      }
      return names;
    }
    function schedulePriority() {
      if (prioTimer) return;
      prioTimer = setTimeout(() => {
        prioTimer = 0;
        try {
          if (settings.marketAuto === false) return; // OFF: nada que priorizar
          const names = visiblePluginNames();
          if (!names.length) return;
          const joined = names.join('|');
          const now = Date.now();
          if (joined === prioLast && now - prioSent < 60000) return;
          if (now - prioSent < 8000) return;
          prioLast = joined;
          prioSent = now;
          fetch(api('dsh-market-es/priority'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ names }),
          }).catch(() => {});
        } catch {
          /* mejor esfuerzo: la cola normal responde */
        }
      }, 1200);
    }

    /* Capa final: traduccion EN EL DOM. El cliente oficial rehidrata las
     * tarjetas desde su propia cache interna cuando cargan las imagenes y el
     * ingles revive por vias que ningun parche del servidor toca. El DOM es lo
     * ultimo que ve la usuaria: aqui sustituimos la descripcion en ingles por
     * su espanol (y lo que falte pasa al frente de la cola via /describe).
     * Solo tocamos el nodo cuya texto EMPIEZA exactamente como el ingles que
     * devolvio el servidor: cero conjeturas, cero riesgo en el resto de la UI. */
    const domAsked = new Map(); // nombre -> cuando se pregunto por ultima vez
    const domKnown = new Map(); // nombre -> { en, es } ya resuelto
    const domOrig = new WeakMap(); // nodo -> su texto original (para el OFF)
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    function cardScopes() {
      const out = [];
      const buttons = Array.from(document.querySelectorAll('button')).filter(
        (b) => /^(Install|Instalar)$/.test((b.textContent || '').trim()) && b.offsetParent !== null,
      );
      for (const b of buttons) {
        let card = null;
        for (let el = b.parentElement, i = 0; el && i < 6; i++, el = el.parentElement) {
          if (/card/i.test(typeof el.className === 'string' ? el.className : '')) {
            card = el;
            break;
          }
        }
        const scope = card || b.parentElement?.parentElement || b.parentElement;
        if (!scope) continue;
        const titleEl = scope.querySelector('h3, h4, [class*="title"], [class*="name"], strong');
        const raw = ((titleEl && titleEl.textContent) || scope.textContent || '').trim();
        const name = raw.split('\n')[0].trim().slice(0, 64);
        if (name.length >= 3) out.push({ scope, name });
        if (out.length >= 16) break;
      }
      return out;
    }
    function descNode(scope, text) {
      const want = norm(text).slice(0, 48);
      if (want.length < 12) return null;
      const nodes = scope.querySelectorAll('p, [class*="desc"], [class*="summary"], [class*="subtitle"], div, span');
      for (const el of nodes) {
        if (el === scope) continue;
        if (el.childElementCount > 2) continue;
        if (el.querySelector('button, img, a, h3, h4, [class*="title"]')) continue;
        const t = norm(el.textContent);
        if (t.length >= want.length && t.startsWith(want)) return el;
      }
      return null;
    }
    function guessDesc(scope) {
      const nodes = scope.querySelectorAll('p, [class*="desc"], [class*="summary"], [class*="subtitle"], div, span');
      for (const el of nodes) {
        if (el === scope) continue;
        if (el.childElementCount > 2) continue;
        if (el.querySelector('button, img, a, h3, h4, [class*="title"]')) continue;
        const t = norm(el.textContent);
        if (t.length >= 60 && t.length <= 1200) return t;
      }
      return '';
    }
    function restoreDom() {
      try {
        for (const el of Array.from(document.querySelectorAll('[data-dshme-es]'))) {
          const orig = domOrig.get(el);
          if (typeof orig === 'string') el.textContent = orig;
          el.removeAttribute('data-dshme-es');
        }
      } catch {
        /* nada que restaurar */
      }
      domKnown.clear();
      domAsked.clear();
    }
    function esDomTranslate() {
      if (settings.marketAuto === false) {
        restoreDom();
        return;
      }
      const cards = cardScopes();
      if (!cards.length) return;
      const now = Date.now();
      const need = [];
      const texts = [];
      const matchFor = new Map(); // nombre -> texto que la tarjeta muestra hoy
      for (const { scope, name } of cards) {
        const known = domKnown.get(name);
        if (known) {
          const target = descNode(scope, known.match);
          if (!target) continue; // ya esta en ES (o React la pinto distinta)
          if (!target.hasAttribute('data-dshme-es')) {
            domOrig.set(target, target.textContent);
            target.setAttribute('data-dshme-es', '1');
          }
          if (norm(target.textContent) !== norm(known.es)) target.textContent = known.es;
          continue;
        }
        const last = domAsked.get(name) || 0;
        if (now - last < 45000) continue;
        domAsked.set(name, now);
        need.push(name);
        // y mandanos tambien lo que la tarjeta muestra: si el cliente oficial
        // la rehidrato con una descripcion vieja, el servidor casa por contenido
        const guess = guessDesc(scope);
        if (guess) {
          texts.push({ n: name, x: guess.slice(0, 160) });
          matchFor.set(name, guess);
        }
      }
      if (!need.length && !texts.length) return;
      fetch(api('dsh-market-es/describe'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ names: need, texts }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const list = Array.isArray(data && data.list) ? data.list : [];
          for (const e of list) {
            if (!e || typeof e.n !== 'string' || typeof e.s !== 'string') continue;
            if (typeof e.t === 'string' && e.t && e.t !== e.s) {
              domKnown.set(e.n, { match: matchFor.get(e.n) || e.s, es: e.t });
            }
          }
        })
        .catch(() => {});
    }

    if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
      new MutationObserver(() => {
        if (esToggleTimer) return;
        esToggleTimer = setTimeout(() => {
          esToggleTimer = 0;
          injectEsToggle();
          schedulePriority();
          esDomTranslate();
        }, 350);
      }).observe(document.documentElement, { childList: true, subtree: true });
      injectEsToggle();
      schedulePriority();
      esDomTranslate();
      pullEsState();
    }


    /* ------------------------------------------------------------------ *
     * Registro
     * ------------------------------------------------------------------ */

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), NS + ': dictionaries');
        /* Idioma fijo: esta pestaña es "en español" siempre, sin importar el
         * idioma de la app (con el idioma en inglés salía traducida al revés). */
        const t = (key, ...args) => {
          let text = DICT.es[key];
          if (typeof text !== 'string') text = key;
          args.forEach((arg, i) => {
            text = text.split('{' + i + '}').join(String(arg));
          });
          return text;
        };
        T = t;

        const register = (name, options, factory) =>
          ctx.slots.inject(name, () => {
            const off = ctx.slots.register(Object.assign({ name }, options), factory);
            return typeof off === 'function' ? off : () => {};
          });

      },
    };
  },
});
