# Ajedrez 101

**Aprende a jugar ajedrez en 10 niveles. Un solo archivo. Sin servidor, sin cuenta, sin internet.**

[![Verificar y publicar](https://github.com/ricardojuanmorales/ajedrez-101/actions/workflows/desplegar.yml/badge.svg)](https://github.com/ricardojuanmorales/ajedrez-101/actions/workflows/desplegar.yml)
[![Código: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue.svg)](LICENSE)
[![Contenido: CC BY-SA 4.0](https://img.shields.io/badge/contenido-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE-CONTENIDO)

### ▶︎ [Jugar ahora](https://ricardojuanmorales.github.io/ajedrez-101/)

---

## Qué es

Una aplicación para aprender ajedrez construida sobre la *Planificación Anual del Taller de Ajedrez (Primer ciclo)* de **Sivael Morales**. No es una app de ajedrez con contenido pedagógico añadido: es esa planificación anual convertida en software ejecutable. Cada nivel, cada acertijo y cada comentario está trazado a una sección concreta del documento.

| | |
|---|---|
| **Tablero 3D** | Piezas Staunton torneadas por código, cámara orbital, vista cenital plana |
| **Notación oficial** | Tabla lateral en español (R D T A C) o internacional (K Q R B N) |
| **10 niveles** | Los 30 principios de apertura, desarrollo y final, transcritos del documento |
| **96 acertijos** | Generados por búsqueda y verificados: solución única garantizada |
| **Rival graduado** | 10 perfiles de fuerza, del *Aprendiz* al *Gran Maestro* |
| **12 grandes maestros** | Cada uno con estilo propio, no solo distinta fuerza |
| **Comentarista experto** | Analiza cada jugada y cita el principio del taller que aplica |
| **Historia** | 6 eras y 13 figuras, cada una ligada a un principio |
| **Tu progreso es tuyo** | Todo local, exportable a JSON, partidas en PGN estándar |

---

## Empezar

**Solo quieres jugar:** abre [la versión publicada](https://ricardojuanmorales.github.io/ajedrez-101/), o descarga `index.html` y ábrelo con doble clic. Funciona sin conexión desde ese momento.

**Quieres desarrollar:**

```bash
git clone https://github.com/ricardojuanmorales/ajedrez-101.git
cd ajedrez-101
npm install

npm test         # 75 pruebas: reglas, acertijos, motor, maestros, comentarista
npm run build    # genera ajedrez-101.html en la raíz
npm run sitio    # genera dist/ tal y como se publica en Pages
npm run servir   # http://localhost:8080
```

Requiere Node 20 o superior. No hay bundler que configurar ni servidor de desarrollo: `npm run build` produce el archivo final y ya está.

---

## Cómo está hecho

Cinco capas con dependencias en una sola dirección. Las dos fronteras marcadas son los puntos por donde el proyecto puede crecer sin reescribirse.

```
┌──────────────────────────────────────────────────────────┐
│  PRESENTACIÓN   Tablero 3D · Notación · Paneles · A11y   │
├──────────────────────────────────────────────────────────┤
│  PEDAGOGÍA      Niveles · Acertijos · Maestros · Coment.  │
├──────────────────────────────────────────────────────────┤
│  ═══ FRONTERA A: interfaz IMotor ════════════════════════ │
│  MOTOR          Búsqueda · Evaluación con estilo         │
├──────────────────────────────────────────────────────────┤
│  REGLAS         chess.js — reglas oficiales FIDE         │
├──────────────────────────────────────────────────────────┤
│  ═══ FRONTERA B: esquema JSON v1.0.0 ════════════════════ │
│  PERSISTENCIA   localStorage ↔ archivo JSON              │
└──────────────────────────────────────────────────────────┘
```

**Frontera A (`IMotor`)** — tres métodos: `elegirJugada`, `evaluarPosicion`, `revisarJugada`. Hoy los implementa el motor local; mañana puede implementarlos un adaptador de Stockfish WASM sin que el resto de la app se entere.

**Frontera B (esquema JSON)** — mientras se respete el esquema versionado, el expediente del aprendiz sobrevive a cualquier reescritura, a un cambio de dispositivo o a la desaparición del proyecto.

### Archivos

| Archivo | Qué hace |
|---|---|
| `src/contenido.js` | Currículo, 30 principios, aperturas, historia, quiz |
| `src/motor.js` | Motor, evaluación con estilo, revisor de jugadas, interfaz `IMotor` |
| `src/maestros.js` | Las 12 personalidades y sus pesos |
| `src/comentarista.js` | Detección de patrones y banco de frases |
| `src/tablero3d.js` | Tablero y piezas Staunton generadas por revolución |
| `src/app.js` | Orquestación, estado, persistencia, accesibilidad |
| `src/generar-acertijos.js` | Generador verificado de acertijos |
| `src/verificar.js` · `src/verificar-nuevas.mjs` | 75 pruebas |
| `src/construir.js` · `src/construir-sitio.js` | Ensamblado a archivo único y a `dist/` |

---

## Tres decisiones que explican el resto

**1. Local-first, no «cloud opcional».** Cero servidor, cero cuenta, cero telemetría, cero red en ejecución. En un aula esto elimina de raíz la gestión de consentimientos de datos de menores: no hay datos que salgan del equipo. El archivo JSON es el formato canónico, no un respaldo.

**2. La fuerza pedagógica no es la fuerza absoluta.** El rival de nivel 1 comete errores *humanos plausibles* —no ve la horquilla, saca la dama pronto, olvida enrocar—, no jugadas absurdas. De una jugada absurda no aprende nadie. Por eso el motor propio y no Stockfish con `Skill Level` bajo.

**3. Ningún contenido de ajedrez se escribe a mano.** Las 96 posiciones se generan por búsqueda y se verifican contra las reglas oficiales exigiendo solución única. Un acertijo con solución falsa destruye la confianza del aprendiz de forma irreparable.

---

## Los 12 maestros

Un maestro no es «el mismo motor con más profundidad» —eso daría doce rivales idénticos con distinta fuerza. Cada uno es un juego distinto de pesos sobre la evaluación, y cada peso está anclado a un principio del documento.

| Maestro | Nivel | Rasgo dominante | Qué practicas |
|---|---|---|---|
| Morphy | 3 | `desarrollo` 3.0 | Enrocar pronto o pagarlo |
| Steinitz | 4 | `peones` 2.0 | Crear debilidades permanentes |
| Tal | 5 | `sacrificio` 0.35 | Calcular en vez de asustarte |
| Capablanca | 6 | `final` 2.4 | No dejarle llegar al final |
| Alekhine | 6 | `ataqueColgadas` 1.9 | Vigilar tus piezas sueltas |
| Botvinnik | 7 | equilibrado | Tener un plan tan claro como el suyo |
| Petrosián | 7 | `reySeguro` 2.6 | Paciencia: no se le puede atacar |
| Fischer | 8 | `error` 0.02 | Precisión absoluta |
| Karpov | 8 | `asfixia` 2.8 | Buscar cambios antes de ahogarte |
| Polgár | 8 | `ataqueColgadas` 2.4 | No dejar nada desprotegido |
| Kasparov | 9 | `reyRival` 2.2 | Defenderte contraatacando |
| Carlsen | 10 | `final` + `asfixia` | Aguantar cien jugadas sin fallar |

---

## Accesibilidad

La app debe poder usarse **sin ratón, sin GPU, sin visión y sin lectura fluida**. El tablero 3D es un realce, nunca el único camino.

- Toda la partida se puede jugar escribiendo las jugadas en notación algebraica
- Tabla de notación semántica con `caption`, `scope` y `aria-label` por jugada
- Región `aria-live` que anuncia turno, jaque y resultado
- Vista cenital plana a un clic para equipos sin GPU
- Alto contraste, tipografía para dislexia y escala de texto hasta 160 %
- Respeto automático de `prefers-reduced-motion`
- Atajos: `←` `→` recorren la partida, `F` gira el tablero, `?` abre la ayuda

---

## Contribuir

Se agradecen las contribuciones, sobre todo de maestros de ajedrez y de docentes. Lee [CONTRIBUTING.md](CONTRIBUTING.md).

Antes de abrir un *pull request*: `npm test` debe pasar en verde. El CI no publica nada si falla una sola prueba.

---

## Licencias

Este proyecto tiene **licencia doble**, y la distinción importa:

- **Código** → [MIT](LICENSE). Úsalo como quieras.
- **Contenido pedagógico** → [CC BY-SA 4.0](LICENSE-CONTENIDO). Los 30 principios, la estructura del currículo y la secuencia por estaciones proceden de *Planificación Anual · Taller de Ajedrez · Primer ciclo*, de **Sivael Morales**. Reutilízalos citando la autoría y compartiendo igual.

Terceros: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2) · [three.js](https://threejs.org) (MIT) · [esbuild](https://esbuild.github.io) (MIT).

---

## Documentación

- [Plan estratégico](docs/plan-estrategico.md) — arquitectura sistémica, base de conocimientos, currículo
- [Resumen ejecutivo y expansión](docs/resumen-ejecutivo.md) — estado y hoja de ruta priorizada
- [Cómo publicar](PUBLICAR.md) — puesta en marcha de GitHub Pages
- [Cambios](CHANGELOG.md)
