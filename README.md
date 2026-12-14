# Market en español (`dsh-market-es`)

¿Ves el **Plugin Market** lleno de plugins increíbles pero todos en inglés? Este plugin añade
**«Market en español»**: una entrada propia en la barra lateral (icono de globo 🌍) y una pestaña
con ese mismo nombre en la página **Plugins** de DeepSeek Harness.

Y desde la **v1.1** además **traduce el Plugin Market oficial desde dentro**: intercepta la
respuesta del catálogo y le inyecta la descripción en español (`description.es`), que el panel
oficial muestra sin enterarse. Un interruptor en la barra de herramientas de «Market en español»
lo activa o desactiva. Ya no hace falta elegir entre los dos mercados.

> **EN:** A Spanish-language storefront for the DSH community catalog. A sidebar entry (globe
> icon) and a Plugins-page tab show the same plugins as *Discover* with machine-translated
> descriptions (Microsoft → Google → MyMemory, cached), Spanish category names and security
> warnings, search in Spanish, and one-click install through the official installer. The UI is
> always Spanish, whatever the app language. Outbound traffic: public catalog, translation
> lookups, and the install request when you press Install.
>
> **v1.1:** it can also translate the **official Plugin Market itself**: the catalog response is
> intercepted and given a Spanish `description` that the official panel picks up natively.
> Toggleable from the «Market en español» toolbar.

## Instalación

```
dsh plugin --profile web add github:ATH-IKI/dsh-market-es
```

(Una vez publicado en el catálogo, también aparece buscándolo como `dsh-market-es` en
**Plugin Market → Discover**.) Reinicia DSH al terminar la instalación.

## Qué hace

- Abre desde cualquier parte: **entrada en la barra lateral** (globo 🌍, «Market en español») o
  pestaña con el mismo nombre dentro de la página **Plugins**.
- Muestra el mismo catálogo comunitario que la pestaña *Discover* de `dshmarket`, con:
  - **Descripciones traducidas al español** automáticamente (traducción bajo demanda: solo se
    traducen las tarjetas que ves, y el resultado queda en caché para la próxima).
  - **Categorías en español** (traducidas a mano, 23 fijas).
  - **Alertas de seguridad en español** (`capabilityRedLines`): por ejemplo «lee credenciales y
    tiene acceso a la red» — clave para decidir qué instalas.
  - Chips de accesos (`capabilities`) en español: shell, red, archivos, credenciales, etc.
- **Busca en español**: tu búsqueda se traduce al inglés para encontrar coincidencias en las
  descripciones originales.
- Botón **Instalar** que reutiliza el instalador oficial de `dshmarket`
  (`POST /dsh-market/install`) — el mismo que usa la pestaña Discover.
- Ficha ampliada de cada plugin con la descripción en español y el texto original en inglés,
  estrellas, descargas, versión, enlaces (repo / ficha / npm) y comando de instalación copiable.
- **Traducción del Plugin Market oficial** (v1.1, activada por defecto): cuando el panel oficial
  pide el catálogo (`/dsh-market/registry`), la respuesta llega con `description.es` añadido — el
  oficial muestra español solo porque su propia cascada dice `description[lang] || description.en`.
  El inglés original queda intacto, comparte caché con esta pestaña, y el interruptor
  **«Traducir el Market oficial»** de la barra de herramientas lo enciende o apaga.
  Además (v1.2), el interruptor **«Traductor ES»** aparece directamente en la barra del Discover
  oficial, al lado de *AI search*, con el mismo look que los controles nativos del market.

## Motores de traducción

En cadena con *fallback* automático (y enfriamiento de 60 s por motor que falle):

1. **Microsoft** (traductor de Microsoft Edge, gratuito, por lotes)
2. **Google** (endpoint `translate.googleapis.com` sin clave)
3. **MyMemory** (último recurso, cuota diaria pequeña)

Puedes forzar uno o apagar la traducción (mostraría solo inglés) desde el selector de la pestaña.
La preferencia se guarda en `localStorage`.

## Qué NO hace

- No modifica el código de `dshmarket` (ni su servidor ni su UI): la pestaña usa puntos de
  extensión oficiales (panel propio + entrada de barra lateral + `plugins.tab`), y la traducción
  del Market oficial es una capa opcional sobre la respuesta del catálogo, desactivable con un
  interruptor y transparente para el panel.
- No envía tus datos: las únicas salidas son el catálogo público
  (`awesome-dsh-plugin.com/plugins.json`), las consultas de traducción y la orden de instalar al
  pulsar **Instalar**.

## Requisitos

- Nada obligatorio. Con `dshmarket` (pestaña Discover) instalado, el botón **Instalar** usa su mismo
  instalador. Sin él, usa el diálogo oficial de instalación de la propia página Plugins.

## Idiomas de la interfaz

La interfaz del plugin está **fijada en español** (no depende del idioma de la app — al fin y al
cabo, ese es el punto del plugin). El contenido del catálogo se traduce siempre al español.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
