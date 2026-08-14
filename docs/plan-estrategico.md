# Ajedrez 101 — Planificación estratégica, sistémica y transdisciplinaria

**Base pedagógica:** *Planificación Anual · Taller de Ajedrez · Primer ciclo*, de Sivael Morales
**Fecha:** 11 de agosto de 2026 · **Estado:** MVP funcional entregado (v1.0.0)

---

## 1. El encuadre transdisciplinario

El documento fuente ya contiene una tesis que conviene hacer explícita antes de diseñar nada: el ajedrez no se enseña como juego, se enseña como **instrumento de desarrollo cognitivo**. La fundamentación nombra tres funciones ejecutivas —atención sostenida, memoria de trabajo, resolución de problemas— y dos disposiciones —creatividad y orden en el pensamiento lógico.

Eso convierte la aplicación en un artefacto que cruza cinco dominios a la vez. No son "capas de features": son cinco lenguajes distintos que deben decir lo mismo.

| Disciplina | Qué aporta | Dónde se ve en la app |
|---|---|---|
| **Pedagogía** | Los 30 principios, la secuencia por estaciones, la evaluación formativa continua | Currículo de 10 niveles con trazabilidad a la página del documento |
| **Ciencia cognitiva** | Carga cognitiva, práctica deliberada, espaciamiento, recuperación activa | Un concepto nuevo por nivel; acertijos antes que partidas; quiz de recuperación |
| **Matemática / IA** | Teoría de juegos, búsqueda con poda, evaluación heurística | Motor con 10 perfiles de fuerza y revisor de jugadas |
| **Diseño e ingeniería** | Accesibilidad, rendimiento, soberanía de datos | Local-first, WCAG AA, un solo archivo, exportación JSON |
| **Historia y cultura** | El ajedrez como objeto cultural con genealogía | Línea del tiempo y galería de maestros, ligada a los principios |

**El criterio holístico que gobierna las decisiones:** cada elemento de la app debe poder responder *"¿de qué parte del documento vengo?"*. Si no puede, sobra. Es la diferencia entre una app de ajedrez con contenido pedagógico pegado encima y una app que **es** la planificación anual ejecutable.

---

## 2. Principios rectores (y sus consecuencias técnicas)

Los principios sin consecuencias son decoración. Estos cuatro se traducen en restricciones duras de arquitectura:

**1. Accesibilidad radical.**
Consecuencia: la app debe ser jugable **sin ratón, sin GPU, sin visión y sin lectura fluida**. Por eso hay entrada de jugadas por texto, tabla de notación navegable con lectores de pantalla, vista cenital plana, alto contraste, tipografía para dislexia y escala de texto hasta 160%. El tablero 3D es un *realce*, nunca el único camino.

**2. Local-first, no cloud-optional.**
Consecuencia: cero servidor, cero cuenta, cero telemetría, cero red en tiempo de ejecución. El progreso vive en `localStorage` y **el archivo JSON es el formato canónico**, no un respaldo. El aprendiz es dueño de su expediente. Esto importa especialmente en contexto escolar: sin consentimiento de datos de menores que gestionar, porque no hay datos que salgan del equipo.

**3. Trazabilidad pedagógica.**
Consecuencia: cada nivel declara en el código su campo `origen` apuntando a la sección del documento. Cada acertijo declara su tipo y su nivel. Nada es arbitrario y todo es auditable por el maestro.

**4. Verificabilidad del contenido.**
Consecuencia: **ninguna posición de ajedrez se escribe a mano.** Todas se generan por búsqueda y se validan contra las reglas oficiales antes de entrar al banco. Es una decisión de integridad: un acertijo con solución falsa destruye la confianza del aprendiz de forma irreparable.

---

## 3. Arquitectura sistémica

Cinco capas con dependencias en una sola dirección. La clave del diseño está en las **dos fronteras marcadas**, que son los puntos donde el sistema puede evolucionar sin reescribirse.

```
┌─────────────────────────────────────────────────────────┐
│  PRESENTACIÓN   Tablero 3D · Notación · Paneles · A11y  │
├─────────────────────────────────────────────────────────┤
│  PEDAGOGÍA      Niveles · Dominio · Acertijos · Quiz     │
├─────────────────────────────────────────────────────────┤
│  ═══ FRONTERA A: interfaz IMotor ═══════════════════════ │
│  MOTOR          Búsqueda · Evaluación · Revisión        │
├─────────────────────────────────────────────────────────┤
│  REGLAS         chess.js — reglas oficiales FIDE        │
├─────────────────────────────────────────────────────────┤
│  ═══ FRONTERA B: esquema JSON v1.0.0 ═══════════════════ │
│  PERSISTENCIA   localStorage ↔ archivo JSON             │
└─────────────────────────────────────────────────────────┘
```

**Frontera A — `IMotor`.** Tres métodos: `elegirJugada(fen, nivel)`, `evaluarPosicion(fen)`, `revisarJugada(fenAntes, san)`. Hoy los implementa el motor local (negamax + poda alfa-beta + quiescencia + tablas pieza-casilla). Mañana los implementa un adaptador de Stockfish WASM. **El resto de la app no se entera.** El adaptador ya está esbozado en `motor.js`.

**Frontera B — el esquema JSON versionado.** Mientras el esquema se respete, el expediente del aprendiz sobrevive a cualquier reescritura de la app, a un cambio de dispositivo o a la desaparición del proyecto. Es la garantía real de local-first: no basta con guardar local, hay que guardar en un formato que siga siendo legible dentro de diez años.

---

## 4. La base de conocimientos — respuesta a tu pregunta central

Preguntaste qué recomiendo para generar juegos de dificultad creciente en 10 niveles. La respuesta corta: **no una sola fuente, sino cuatro capas de conocimiento con roles distintos.** Confundirlas es el error clásico de este tipo de proyectos.

### Capa 1 · Conocimiento normativo — las reglas

**Recomendación: chess.js (licencia BSD-2, ~40 KB).**
No escribas tu propio motor de reglas. El enroque, la captura al paso, la triple repetición y la regla de 50 jugadas tienen casos límite que llevan décadas depurándose. chess.js ya los tiene. Es la única capa donde la respuesta correcta es "usa lo que existe y no lo toques".

### Capa 2 · Conocimiento heurístico — la fuerza graduada

**Recomendación: motor propio para el MVP, Stockfish WASM en fase 2. Y aquí está el matiz importante.**

Stockfish es el motor más fuerte del mundo, y por eso mismo es un **mal rival pedagógico sin adaptación**. Su parámetro `Skill Level` produce rivales que juegan bien y de pronto sueltan una jugada absurda. Un principiante no aprende de eso: aprende de un rival que comete **errores humanos plausibles** —no ve la horquilla, saca la dama temprano, olvida enrocar.

Por eso el MVP usa un motor propio con dos ejes independientes:

- **Profundidad de búsqueda** (1 a 4 plies): cuánto calcula.
- **Ruido + tasa de error deliberado** (42% a 0%): cuán humano falla.

Los diez perfiles van de *Aprendiz* a *Gran Maestro*. Las tablas pieza-casilla no son genéricas: codifican los principios del propio documento —el centro vale más (principio 8 de apertura), el caballo en el borde vale menos, y el rey cambia de tabla en el final para volverse activo (principio 2 del final del juego). **El motor enseña lo mismo que enseña el texto.**

Stockfish entra en fase 2 para lo que sí hace mejor que nadie: análisis post-partida profundo.

### Capa 3 · Conocimiento táctico — el banco de acertijos

**Recomendación: generador verificado propio como base, base de Lichess como enriquecimiento opcional.**

La opción obvia es la [base de puzzles de Lichess](https://database.lichess.org/): millones de posiciones, licencia CC0, con `Rating` y `Themes` ya etiquetados. El rating mapea limpiamente a los 10 niveles. Es un recurso excelente **y lo recomiendo para fase 2** — pero tiene tres problemas para un MVP local-first:

1. **Peso.** El CSV completo son cientos de MB. Incompatible con un archivo único que se abre con doble clic.
2. **Procedencia.** Vienen de partidas reales entre humanos: posiciones con 25 piezas donde el motivo táctico está enterrado en ruido visual. Terrible para el nivel 4.
3. **Desalineación.** Sus temas son los de Lichess, no los 30 principios del documento.

Lo que implementé en su lugar —y es la pieza de la que estoy más convencido— es un **generador por búsqueda dirigida con verificación obligatoria**:

```
Receta (piezas por bando, nivel)
  → posición aleatoria legal
  → filtro barato (¿hay jaque? ¿hay captura?)
  → búsqueda exhaustiva de la solución
  → EXIGIR unicidad de la solución
  → verificación independiente con las reglas oficiales
  → banco
```

Tres propiedades que ninguna base descargada te da:

- **Legibilidad graduada.** El nivel 4 son mates en 1 con 3 piezas en el tablero. El motivo táctico *es* la posición, no está escondido. La dificultad se controla por número de piezas, profundidad del mate y ganancia material exigida.
- **Unicidad garantizada.** Si hay dos soluciones, la posición se descarta. El aprendiz nunca ve "incorrecto" ante una jugada que también ganaba.
- **Cantidad ilimitada y gratuita.** Cambias la semilla y tienes otras noventa. El banco embebido pesa unos pocos KB.

**Las tres recetas de generación por tipo:** `mate1` (mate en 1 con solución única), `mate2` (mate en 2 forzado contra *toda* defensa) y `gana` (ganancia material ≥ 3 peones con margen claro sobre la segunda mejor jugada).

Camino de crecimiento en fase 2: un script local que el maestro corre una vez para filtrar el CSV de Lichess a un subconjunto curado —digamos, 2.000 puzzles con ≤ 8 piezas, popularidad alta y temas mapeados a los principios— y lo exporta al mismo formato JSON del banco. La app no cambia; solo se le da un banco más grande.

### Capa 4 · Conocimiento declarativo — el currículo y la cultura

**Recomendación: escrito a mano, transcrito literalmente del documento, versionado en el código.**

Esta capa no se genera ni se descarga. Los 30 principios están transcritos palabra por palabra. Las aperturas clásicas son diez, con su idea estratégica en una línea. La historia son seis eras y trece maestros. El quiz son 48 preguntas ligadas a los principios.

Es la capa más pequeña en líneas de código y la que sostiene todo lo demás: es lo que hace que esto sea *el taller de Sivael Morales* y no una app genérica de ajedrez.

---

## 5. El currículo de 10 niveles

Cada nivel es una unidad con **una** idea central, tres modos de práctica y un umbral de dominio explícito. La columna *Origen* es la trazabilidad al documento.

| # | Nivel | Estación | Origen en el documento | Rival | Dominio requerido |
|---|---|---|---|---|---|
| 1 | El tablero y la notación | Verano | Lectura y escritura del ajedrez | — | Quiz 4/5 |
| 2 | Movimiento y valor de las piezas | Verano | Movimiento de las piezas y sus valores | — | Quiz 5/5 |
| 3 | Reglas generales y especiales | Verano | Reglas generales / especiales | Aprendiz | 1 partida + Quiz 5/5 |
| 4 | Jaque y mates elementales | Verano | Jaque mate con diferentes combinaciones | Aprendiz | 5 acertijos + 1 partida |
| 5 | Los 10 principios de apertura | Verano | Contenidos, p. 1 | Principiante | 5 acertijos + 2 partidas |
| 6 | Salidas clásicas | Otoño | Salidas clásicas | Novato | 6 acertijos + 2 partidas |
| 7 | Táctica: combinaciones simples | Otoño | Tácticas básicas y combinaciones | Escolar | 8 acertijos + 3 partidas |
| 8 | Los 10 principios del desarrollo | Invierno | Contenidos, p. 2 | Club fuerte | 8 acertijos + 3 partidas |
| 9 | Los 10 principios del final | Invierno | Contenidos, p. 2 | Federado | 8 acertijos + 3 partidas |
| 10 | Evaluación y juego completo | Primavera | Criterios de evaluación del juego | Maestro | 10 acertijos + 4 partidas |

**Nota sobre la progresión de dificultad.** No sube por una sola variable, sino por cuatro simultáneas, que es como sube la dificultad en la realidad:

1. **Complejidad conceptual** — de "esta casilla se llama e4" a "en esta posición pesa más la estructura que el material".
2. **Fuerza del rival** — profundidad 1 → 4, error 42% → 0%.
3. **Densidad de los acertijos** — 3 piezas → 8 piezas; mate en 1 → mate en 2 forzado → cálculo material profundo.
4. **Exigencia de dominio** — 0 acertijos requeridos en el nivel 1, 10 en el nivel 10.

**El umbral es de dominio, no de exposición.** No avanzas por haber visto el contenido, sino por haber demostrado los tres ejes: resolver (acertijos), aplicar (partidas) y explicar (quiz). Es exactamente la evaluación formativa que pide el documento: *"se realizará en cada sesión con el fin de ajustar el método a las necesidades específicas de cada aprendiz"*.

---

## 6. El esquema JSON del progreso

El contrato de datos. Versionado desde el día uno.

```json
{
  "esquema": "ajedrez101/progreso/1.0.0",
  "version": "1.0.0",
  "creado": "2026-08-11T14:00:00.000Z",
  "actualizado": "2026-08-11T16:30:00.000Z",
  "aprendiz":  { "nombre": "Ricardo", "notacion": "es" },
  "ajustes":   { "tema": "oscuro", "contraste": "normal",
                 "dislexia": "no", "tamaño": 1, "animar": true },
  "nivelActual": 4,
  "niveles": {
    "4": {
      "acertijos": ["mate1-n4-3", "mate1-n4-7"],
      "partidas":  { "jugadas": 3, "ganadas": 2, "tablas": 0 },
      "quiz":      { "mejor": 4, "intentos": 2 },
      "completado": false
    }
  },
  "acertijosResueltos": ["mate1-n4-3", "mate1-n4-7"],
  "historial": [
    { "fecha": "...", "nivel": 4, "resultado": "victoria",
      "jugadas": 31, "pgn": "1. e4 e5 2. Nf3 ..." }
  ],
  "bitacora": [
    { "fecha": "...", "nivel": 4, "texto": "Hoy entendí la escalera de torres." }
  ],
  "resumen": {
    "nivelesCompletados": [1, 2, 3],
    "acertijos": 2, "partidas": 3,
    "porcentajePorNivel": { "1": 100, "2": 100, "3": 100, "4": 45 }
  }
}
```

Cuatro decisiones que vale la pena señalar:

- **Las partidas se guardan en PGN**, el estándar internacional. Se pueden abrir en cualquier programa de ajedrez del mundo. Sin encierro de datos.
- **`resumen` es redundante a propósito.** Permite que un maestro lea el archivo de un vistazo sin recalcular nada.
- **`bitacora`** materializa la evaluación reflexiva del documento: el aprendiz escribe qué entendió. Es dato cualitativo que ningún porcentaje captura.
- **`esquema` versionado** permite migraciones futuras sin romper archivos viejos.

**Flujo previsto en el aula:** el estudiante exporta su JSON al final de la sesión y se lo envía al maestro. El maestro tiene el expediente completo —qué acertijos resolvió, cuántas partidas ganó, qué escribió en la bitácora, con qué PGN— sin que nadie haya montado un servidor ni recogido consentimientos de datos de menores.

---

## 7. Accesibilidad — el detalle de la implementación

| Barrera | Solución implementada |
|---|---|
| Sin ratón / motricidad limitada | Entrada de jugadas por texto en notación algebraica; toda la interfaz navegable con Tab; atajos ←/→/F/? |
| Ceguera y baja visión | Tabla de notación semántica con `<caption>`, `scope` y `aria-label` por jugada; región `aria-live` que anuncia turno, jaque y resultado; escala de texto hasta 160%; modo alto contraste |
| Sin GPU / equipos modestos | Vista cenital plana a un clic; animaciones desactivables; el archivo pesa menos que una foto |
| Dislexia | Tipografía alternativa con espaciado aumentado de letras y palabras |
| Sensibilidad al movimiento | Respeto automático de `prefers-reduced-motion` + interruptor manual |
| Idioma | Notación en español (R D T A C) como opción por defecto, internacional (K Q R B N) opcional. **El aprendiz aprende la notación en su idioma, que es la oficial FIDE en lengua local.** |
| Sin internet / conectividad intermitente | Cero peticiones de red en tiempo de ejecución |

---

## 8. Historia y grandes maestros — el criterio de diseño

La sección de historia podría ser una lista de nombres y fechas. Sería inútil.

El criterio aplicado: **cada maestro está ligado a un principio del documento**. Capablanca aparece asociado a los principios del final del juego; Alekhine y Kasparov a los de apertura; Karpov y Tal a los del desarrollo. La historia deja de ser trivia y se vuelve la respuesta a *"¿de dónde salió esta regla que me estás pidiendo que siga?"*.

Seis eras (orígenes, romántica, científica, soviética, Fischer, máquinas) y trece maestros —incluyendo a Capablanca, que para un público hispanohablante y caribeño es una figura cercana, y a Judit Polgár, cuya presencia importa por razones que no hace falta explicar.

---

## 9. Hoja de ruta

**Fase 0 — MVP (entregado hoy).** Tablero 3D, reglas oficiales, motor de 10 niveles, banco de acertijos verificados, currículo completo, quiz, historia, exportación JSON, accesibilidad AA. Un archivo, sin instalación.

**Fase 1 — Consolidación (2–4 semanas).**
Instalable como PWA (funciona offline desde la pantalla de inicio del celular). Repetición espaciada: los acertijos fallados vuelven a los 1, 3 y 7 días. Vista de maestro que lee varios JSON y muestra el panel del grupo. Más acertijos por nivel (basta subir el objetivo del generador).

**Fase 2 — Profundidad (1–3 meses).**
Adaptador Stockfish WASM para análisis post-partida con gráfica de evaluación. Importador del CSV de Lichess a formato propio. Detección automática de motivos tácticos para etiquetar acertijos. Reconocimiento de aperturas en vivo ("estás jugando una Española").

**Fase 3 — Comunidad (3–6 meses).**
Editor de posiciones para que el maestro cree sus propios acertijos. Modo dos jugadores en el mismo equipo. Exportación del expediente a PDF imprimible. Traducción a inglés manteniendo la notación local configurable.

---

## 10. Riesgos y decisiones abiertas

| Riesgo | Mitigación |
|---|---|
| El motor local es débil comparado con Stockfish | Es deliberado: la fuerza pedagógica ≠ fuerza absoluta. La frontera `IMotor` permite cambiarlo cuando el nivel 10 se quede corto. |
| Acertijos generados al azar sin "belleza" de composición | Los filtros de unicidad y de pocas piezas ya producen posiciones limpias. Fase 2 puede añadir un banco curado de estudios clásicos. |
| `localStorage` se puede borrar por accidente | Por eso el JSON es el formato canónico. Convendría recordar la exportación cada N sesiones. |
| Un archivo HTML de ~800 KB | Es menos que una foto de celular y se carga instantáneo desde disco. El costo se paga una vez. |
| El 3D excluye equipos viejos | Fallback cenital + toda la funcionalidad accesible por texto. Pendiente: renderizador 2D puro si aparece hardware sin WebGL. |

**Decisiones que quedan abiertas para ti:**

1. **¿Público objetivo exacto?** El documento dice "primer ciclo". Si son niños de 6–8 años, conviene subir el tamaño de tipografía por defecto y recortar texto en los paneles. Si son 10–14, está bien como está.
2. **¿Uso individual o de aula?** Si es de aula, la vista de maestro de fase 1 sube a prioridad máxima.
3. **¿Cuántos acertijos por nivel?** Ahora hay 6 por receta. Subir a 20 es cambiar un número y volver a correr el generador.
4. **¿Español de Puerto Rico?** Si hay vocabulario local del taller que difiera del que usé, se ajusta en un solo archivo.

---

## 11. Métricas de éxito

No métricas de producto (retención, sesiones). Métricas de aprendizaje, que es lo que pide el documento:

- **Tasa de dominio por nivel** — % de aprendices que cruzan el umbral. Si un nivel tiene una tasa muy baja, el problema es del nivel, no del aprendiz.
- **Acertijos hasta el primer acierto** — cuántos intentos necesita alguien en cada tipo. Mide adquisición del patrón.
- **Pérdida media en centipeones por partida** — baja con el tiempo si la enseñanza funciona. Es medible y objetiva.
- **Densidad de la bitácora** — si los aprendices escriben, están metacognitivamente activos.

---

## Anexo · Archivos entregados

| Archivo | Qué es |
|---|---|
| `ajedrez-101.html` | La aplicación completa. Doble clic para abrir. Sin instalación, sin internet. |
| `src/contenido.js` | Currículo, 30 principios, aperturas, historia, maestros, quiz |
| `src/motor.js` | Motor de ajedrez, 10 perfiles de fuerza, revisor de jugadas, interfaz `IMotor` |
| `src/tablero3d.js` | Tablero 3D y piezas Staunton torneadas por código |
| `src/app.js` | Orquestación, estado, persistencia, accesibilidad |
| `src/estilos.css` | Diseño y temas de accesibilidad |
| `src/generar-acertijos.js` | Generador de acertijos verificados |
| `src/construir.js` | Ensamblador a archivo único |
| `src/banco-acertijos.json` | Banco generado y verificado |

**Para regenerar el banco con más acertijos:**
```bash
npm install chess.js three esbuild
node src/generar-acertijos.js 20 > src/banco-acertijos.json
node src/construir.js
```

---

### Fuentes

- Documento fuente: *Planificación Anual · Taller de Ajedrez · Primer ciclo*, Sivael Morales
- [Base de datos abierta de Lichess](https://database.lichess.org/) — puzzles bajo licencia CC0
- [Lichess/chess-puzzles en Hugging Face](https://huggingface.co/datasets/Lichess/chess-puzzles) — espejo del conjunto de datos
- chess.js (BSD-2) · three.js (MIT) · esbuild (MIT)
