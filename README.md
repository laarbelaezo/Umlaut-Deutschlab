# Umlaut · Deutschlab (A1–C2)

Laboratorio interactivo y modular de gramática, morfología y lexicología del alemán desde el nivel **A1.1 hasta C2.2** (92 temas del MCER, 920 ejercicios autocorregibles y herramientas léxicas sincronizadas).

## Estructura del proyecto

- `index.html`: Página principal con buscador unificado, tablas de flexión completa, explorador contrastivo de *Wortfeld* / *Wortfamilie*, entrenador de género (`der / die / das`) y currículo por niveles.
- `niveles/a1-1.html` … `niveles/c2-2.html`: Los 12 subniveles del MCER con teoría, ejemplos y evaluaciones diagnósticas de 10 ítems por tema.
- `data/`: **Bancos léxicos en formato JSON** independientes y enlazables:
  - `data/manifest.json`: Índice maestro que enlaza todos los archivos `.json` activos.
  - `data/verbs.json`: Banco de verbos (formas primitivas, auxiliar, valencia, tipo y enlaces a campo/familia).
  - `data/nouns.json`: Banco de sustantivos para el entrenador de género (`der`, `die`, `das`) y declinación.
  - `data/adjectives.json`: Banco de adjetivos con grados de comparación (*Positiv, Komparativ, Superlativ*).
  - `data/wortfelder.json`: Campos semánticos (*Wortfelder*).
  - `data/wortfamilien.json`: Familias léxicas (*Wortfamilien*).
  - `data/gender_rules.json`: Reglas morfológicas y semánticas de género gramatical.
- `assets/css/`: Hojas de estilo modulares (`tokens.css`, `layout.css`, `components.css`, `exercises.css`, `styles.css`).
- `assets/js/`: Lógica modular (`data.js`, `app.js`, `flexion.js`, `wortfeld.js`, `trainer.js`, `exercises.js`, `progress.js`, `search.js`, `search-data.js`, `theme.js`).

## Cómo ampliar el vocabulario

1. Abre cualquiera de los archivos en `data/` (`verbs.json`, `nouns.json`, `adjectives.json`, `wortfelder.json`, `wortfamilien.json` o `gender_rules.json`) y añade nuevos objetos siguiendo la misma estructura JSON.
2. Si deseas dividir un banco en varios archivos (por ejemplo `data/verbs_b2.json` o `data/nouns_medicina.json`), créalo dentro de `data/` y añade su ruta en `data/manifest.json`.
3. Al abrir el portal mediante un servidor local (`python -m http.server`, Live Server) o GitHub Pages, `assets/js/data.js` carga y enlaza automáticamente todos los archivos JSON declarados en `data/manifest.json`.

## Licencia

**Umlaut · Deutschlab** © 2026 por **Leonardo Alfonso Arbeláez Olarte** se distribuye bajo licencia [Creative Commons Atribución-CompartirIgual 4.0 Internacional (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/deed.es) — [Sitio oficial](https://laarbelaezo.github.io/Umlaut-Deutschlab/). Los bancos léxicos derivados de [Kaikki.org](https://kaikki.org/) / [Wiktionary](https://www.wiktionary.org/) conservan la licencia **CC BY-SA**.
