# Market en español (`dsh-market-es`)

¿Ves el **Plugin Market** lleno de plugins increíbles pero todos en inglés? Este plugin
**traduce el Plugin Market oficial al español, desde dentro y sin pestañas propias**.

Desde la **v2.0** el motor vive en el **servidor**: envuelve el cargador del catálogo de
`dshmarket` y cada descripción que pide el Discover oficial (escritorio o web) llega ya
traducida al español, con **caché persistente** (se calienta sola al arrancar). El panel oficial
no se entera: para él es una respuesta normal de su propio catálogo.

> **EN:** Translates the official DSH Plugin Market itself. A server-side wrapper around
> `dshmarket`'s catalog loader rewrites plugin descriptions to Spanish (Microsoft → Google →
> MyMemory cascade, persistent cache warmed at startup), so desktop and web clients both see
> Spanish cards in the official *Discover* tab. A «Traductor ES» switch next to *AI search* turns
> it on/off. No separate tab or panel anymore — just the official market, in Spanish.

## Instalación

```
dsh plugin --profile web add github:ATH-IKI/dsh-market-es
```

(Una vez publicado en el catálogo, también aparece buscándolo como `dsh-market-es` en
**Plugin Market → Discover**.) Reinicia DSH al terminar la instalación.

## Qué hace

- **Traduce las descripciones del Discover oficial** (plugins y sus tarjetas: descripción
  principal y detalles) al español, en el panel oficial y en cualquier cliente (desktop/web),
  sin que el market haga nada distinto.
- **Caché persistente** en `~/.dsh/dsh-market-es/cache.json`: cada texto solo se traduce una
  vez; el arranque hace *warm-up* de los textos nuevos del catálogo.
- **Caché semilla empaquetada** (`seed/cache.json`, ~15.7k textos ya traducidos): cualquier
  instalación nueva —Windows, macOS o Linux— abre el Market **en español desde el minuto 0**,
  sin horas de calentamiento. Al montar solo rellena claves faltantes (nunca pisa traducciones
  locales más frescas). Para refrescarla antes de publicar: `node tools/refresh-seed.mjs`.
- **Interruptor «Traductor ES»** en la barra del Discover oficial, junto a *AI search*, con el
  look nativo: al apagarlo, el servidor deja de traducir y todo vuelve al inglés original al
  recargar. Su estado se sincroniza con el servidor (`GET/POST /dsh-market-es/settings`) y
  sobrevive reinicios.
- **Traducción bajo demanda con cola**: los textos que aún no están en caché se sirven en
  inglés y se reemplazan al traducir; nunca bloquea la carga del catálogo.
- Se apaga solo si `dshmarket` no está: no registra nada ni estorba.

## Motores de traducción

En cadena con *fallback* automático (y enfriamiento por motor que falle):

1. **Microsoft** (traductor de Microsoft Edge, gratuito, por lotes)
2. **Google** (endpoint `translate.googleapis.com` sin clave)
3. **MyMemory** (último recurso, cuota diaria pequeña)

## Qué NO hace

- **No tiene pestaña ni panel propio** (desde v2.0; antes «Market en español»). Tampoco
  envuelve `fetch` del cliente. La traducción ocurre en el servidor local, una sola vez por
  texto y por perfil (caché persistente en `~/.dsh/dsh-market-es/`), más una capa DOM que
  repasa las tarjetas visibles y pregunta al mismo servidor por lo que falte.
- **Parchea `lib/registry.js` de `dshmarket` en disco** (desde v2.0.6), con respaldo
  `registry.js.dshme-orig` y marcador `loadRegistry v3`. Si `dshmarket` se actualiza y
  sobrescribe ese archivo, el plugin lo vuelve a parchear solo al montar (tras reiniciar la
  app). Kill-switch: restaurar el respaldo, o desinstalar el plugin.
- No envía tus datos: las únicas salidas son el catálogo público
  (`awesome-dsh-plugin.com/plugins.json`) y las consultas de traducción.

## Requisitos

- `dshmarket` (el Plugin Market oficial) para que haya catálogo que traducir. Sin él, el plugin
  queda inofensivamente inactivo.

## Autochequeo

```
node test-patch.mjs   # 9/9: hidratación de caché, trim, cola, puertas de estado…
```

## Idiomas de la interfaz

El interruptor y sus textos están **fijados en español** (no depende del idioma de la app — al
fin y al cabo, ese es el punto del plugin).

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
