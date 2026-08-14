# Ajedrez 101 — Resumen ejecutivo y mapa de expansión

**Versión 1.1.0** · 12 de agosto de 2026
**Base pedagógica:** *Planificación Anual · Taller de Ajedrez · Primer ciclo*, de Sivael Morales

---

## 1. Qué es, en un párrafo

Ajedrez 101 es un **archivo HTML de 687 KB** que se abre con doble clic y enseña a jugar ajedrez en diez niveles. No requiere instalación, cuenta, servidor ni conexión a internet. Cada elemento —los niveles, los acertijos, el rival, los comentarios— está trazado a una sección concreta de la planificación anual del taller. No es una app de ajedrez con contenido pedagógico añadido: es la planificación anual convertida en software ejecutable.

---

## 2. Estado actual

| Componente | Estado | Detalle |
|---|---|---|
| Tablero 3D | ✅ | Piezas Staunton torneadas por código, cámara orbital, vista cenital, sin archivos externos |
| Reglas oficiales | ✅ | chess.js: enroque, al paso, coronación, ahogado, repetición, 50 jugadas |
| Notación oficial | ✅ | Tabla lateral izquierda, español (R D T A C) o internacional, navegable y accesible |
| Currículo de 10 niveles | ✅ | Los 30 principios transcritos literalmente, con trazabilidad al documento |
| Acertijos | ✅ | 96 posiciones generadas y verificadas, solución única garantizada |
| Rival graduado | ✅ | 10 perfiles de fuerza, del Aprendiz al Gran Maestro |
| **Retos contra 12 grandes maestros** | ✅ **nuevo** | Cada uno con estilo de juego propio, no solo distinta fuerza |
| **Comentarista experto** | ✅ **nuevo** | Analiza cada jugada y cita el principio del taller que aplica |
| Quiz por nivel | ✅ | 48 preguntas ligadas a los principios |
| Historia y maestros | ✅ | 6 eras, 13 figuras, cada una ligada a un principio |
| Progreso local + JSON | ✅ | localStorage + exportación e importación, partidas en PGN |
| Accesibilidad | ✅ | Jugable sin ratón, sin GPU y con lector de pantalla |
| **Verificación** | ✅ | **75 pruebas automatizadas en verde** |

**Lo que no está verificado:** el render 3D en un navegador real. El entorno de desarrollo no tiene navegador disponible, así que la parte visual está comprobada por revisión de código y por las pruebas de la API de three.js, no por ejecución. Todo lo demás —reglas, acertijos, motor, personalidades, comentarista, persistencia— sí se ejecuta y se comprueba.

---

## 3. Las dos funciones nuevas

### 3.1 Retar a un gran maestro

**La decisión de diseño clave:** un maestro no es «el mismo motor con más profundidad». Eso produciría doce rivales idénticos con distinta fuerza, que no enseña nada. Cada maestro es **un juego distinto de pesos sobre la función de evaluación**, y cada peso está anclado a un principio del documento.

Hay catorce dimensiones de estilo. Estas son las que más se notan:

| Peso | Qué cambia | Principio del taller |
|---|---|---|
| `sacrificio` | Cuánto duele ir perdiendo material | Apertura 10 |
| `reyRival` | Ganas por acercar piezas al rey contrario | Desarrollo 8 |
| `asfixia` | Penaliza la movilidad del **rival** | Desarrollo 9 |
| `colgadas` | Castigo por dejar piezas sin defender | Desarrollo 3 |
| `ataqueColgadas` | Premio por atacar piezas sin defender | Desarrollo 7 |
| `cambios` / `final` | Prisa por simplificar y llegar al final | Final 2 y 4 |
| `desarrollo` | Sacar piezas cuanto antes | Apertura 2 y 3 |
| `riesgo` | Disposición a apartarse de la jugada objetivamente mejor | — |

Los doce disponibles, con lo que practicas jugando contra cada uno:

| Maestro | Nivel | Rasgo dominante | Practicas |
|---|---|---|---|
| Morphy | 3 | `desarrollo` 3.0 | Enrocar pronto o pagarlo |
| Steinitz | 4 | `peones` 2.0, `riesgo` 0.4 | Crear debilidades permanentes |
| Tal | 5 | `sacrificio` 0.35, `reyRival` 2.6 | Calcular en vez de asustarte |
| Capablanca | 6 | `final` 2.4, `cambios` 2.2 | No dejarle llegar al final |
| Alekhine | 6 | `ataqueColgadas` 1.9 | Vigilar tus piezas sueltas |
| Botvinnik | 7 | equilibrado, `riesgo` 0.3 | Tener un plan tan claro como el suyo |
| Petrosián | 7 | `reySeguro` 2.6, `colgadas` 2.4 | Paciencia: no se le puede atacar |
| Fischer | 8 | todo alto, `error` 0.02 | Precisión absoluta |
| Karpov | 8 | `asfixia` 2.8 | Buscar cambios antes de ahogarte |
| Polgár | 8 | `ataqueColgadas` 2.4 | No dejar nada desprotegido |
| Kasparov | 9 | `reyRival` 2.2, `movilidad` 1.9 | Defenderte contraatacando |
| Carlsen | 10 | `final` 1.9, `asfixia` 1.9 | Aguantar cien jugadas sin fallar |

**Verificado:** en tres posiciones de diagnóstico los doce maestros eligen entre 5 y 6 jugadas distintas. No son el mismo motor con otra etiqueta.

**El obstáculo técnico que hubo que resolver.** La primera versión tardaba **13 segundos por jugada** — habría congelado el navegador. Dos causas: la evaluación recorría el tablero dos veces reservando memoria en cada llamada, y la búsqueda de quiescencia se disparaba en posiciones abiertas con damas. La solución fue reescribir la evaluación en una sola pasada sin reservas de memoria, acotar la quiescencia a 2 plies y añadir **profundidad adaptativa**: si hay más de 40 jugadas legales, se recorta un ply. Peor tiempo actual: **2,2 segundos**.

### 3.2 El comentarista experto

**Regla de oro:** solo afirma lo que puede demostrar sobre el tablero. Es un sistema de reglas, no un modelo de lenguaje, y esa restricción es una ventaja pedagógica: nunca inventa, y siempre remite a algo que el aprendiz ya ha estudiado.

Detecta y explica:

- **Táctica:** horquillas (incluida la variante con jaque), piezas propias colgadas, piezas rivales sin defensa, jaques.
- **Apertura:** peón central de salida, enroque, dama temprana, mover dos veces la misma pieza, exceso de jugadas de peón, caballo antes que alfil, sacar el rey.
- **Medio juego:** cambiar con ventaja material, atacar con más de una pieza, contraataque en desventaja.
- **Final:** actividad del rey, coronación, avance de peones, torres y peones pasados.
- **Calidad objetiva:** integrado con el revisor del motor, que cuantifica la pérdida en centipeones.

Cada comentario lleva **la cita del principio**: «Apertura · Principio 6», «Desarrollo · Principio 7». Salida en texto y, opcionalmente, en voz mediante la síntesis del navegador — que también funciona sin internet.

**Verificado con pruebas de falsedad**, que es lo que de verdad importa aquí: no anuncia mate si no hay mate, no dice «horquilla» si no ataca dos piezas, no avisa de pieza colgada si está defendida, y no habla de dama temprana fuera de la apertura. Cada aserción se comprueba de forma independiente contra el tablero. Sobrevive a 200 jugadas aleatorias sin romperse.

---

## 4. Las cuatro decisiones que definen el producto

**1. Local-first no es «cloud opcional».** Cero servidor, cero cuenta, cero telemetría, cero red en ejecución. En contexto escolar esto elimina de raíz la gestión de consentimientos de datos de menores: no hay datos que salgan del equipo. El archivo JSON es el formato canónico, no un respaldo.

**2. Un solo archivo.** Cuesta 687 KB —menos que una foto de celular— y a cambio la app funciona en cualquier equipo, para siempre, sin depender de que un CDN siga vivo dentro de cinco años.

**3. La fuerza pedagógica no es la fuerza absoluta.** El rival de nivel 1 comete errores *humanos plausibles*: no ve la horquilla, saca la dama pronto, olvida enrocar. Stockfish con `Skill Level` bajo juega bien y de pronto suelta una jugada absurda, de la que nadie aprende.

**4. Ningún contenido de ajedrez se escribe a mano.** Las 96 posiciones se generan por búsqueda y se verifican contra las reglas oficiales, exigiendo solución única. Un acertijo con solución falsa destruye la confianza del aprendiz de forma irreparable.

---

## 5. Mapa de expansión

Ordenado por relación impacto/esfuerzo. La columna «esfuerzo» supone una persona trabajando.

### Nivel A — alto impacto, esfuerzo bajo (días)

| Expansión | Esfuerzo | Por qué importa |
|---|---|---|
| **Más acertijos** | 1 h | Es cambiar un número y volver a correr el generador. De 96 a 500 sin tocar código. |
| **PWA instalable** | 1 día | Icono en el móvil, arranque sin navegador. Cambia por completo la percepción de «app». |
| **Repetición espaciada** | 2 días | Los acertijos fallados vuelven a los 1, 3 y 7 días. Es la intervención con más evidencia en aprendizaje. |
| **Vista de maestro** | 3 días | Lee varios JSON y muestra el panel del grupo. Convierte una app individual en herramienta de aula. |
| **Exportar expediente a PDF** | 2 días | El maestro necesita papel para reuniones y evaluaciones formales. |
| **Reloj de ajedrez** | 1 día | «Considerando el tiempo» es contenido explícito de la estación de Invierno del documento. |

### Nivel B — alto impacto, esfuerzo medio (semanas)

| Expansión | Esfuerzo | Por qué importa |
|---|---|---|
| **Análisis post-partida con gráfica** | 1 semana | Ver la curva de evaluación de tu propia partida es el momento en que la gente entiende su nivel real. |
| **Stockfish WASM opcional** | 1 semana | La frontera `IMotor` ya existe: es escribir el adaptador. Da análisis profundo cuando hay internet. |
| **Importador de la base de Lichess** | 1 semana | Script local que filtra el CSV (CC0) a un subconjunto curado. De 96 a 5.000 acertijos con temas etiquetados. |
| **Reconocimiento de aperturas en vivo** | 4 días | «Estás jugando una Española» mientras juegas. Conecta la teoría del nivel 6 con la práctica. |
| **Editor de posiciones** | 1 semana | El maestro crea sus propios acertijos para su grupo. Multiplica el contenido sin programar. |
| **Modo dos jugadores** | 3 días | Dos aprendices en el mismo equipo, con el comentarista arbitrando. |
| **Comentarista con voz mejorada** | 4 días | Selección de voz, velocidad y modo «solo lo importante» para no saturar. |

### Nivel C — transformadoras, esfuerzo alto (meses)

| Expansión | Esfuerzo | Por qué importa |
|---|---|---|
| **Revivir partidas históricas** | 3 semanas | Reproduces una partida célebre y tienes que encontrar la jugada del maestro. Cierra el círculo entre la sección de Historia y el juego. Fue una de las opciones que descartaste; sigue siendo la mejor expansión de la sección histórica. |
| **Rutas adaptativas** | 1 mes | El currículo se reordena según los errores del aprendiz. Requiere datos de muchas sesiones para calibrar. |
| **Torneo de maestros** | 2 semanas | Escalera: vences a Morphy y desbloqueas a Steinitz. Gamificación con sentido pedagógico. |
| **Multijugador local en red** | 1 mes | Aula conectada sin servidor externo (WebRTC). Complejo pero mantiene el local-first. |
| **Comentarista con IA opcional** | 2 semanas | Comentarios más ricos, pero rompe el local-first y añade coste. Solo como añadido, nunca sustituyendo al de reglas. |
| **Traducción y localización** | 3 semanas | Inglés manteniendo la notación local configurable. Abre el proyecto fuera del ámbito hispanohablante. |

### Lo que recomendaría hacer primero

Si tuviera que elegir **tres** cosas: **PWA instalable** (cambia la percepción del producto por un día de trabajo), **repetición espaciada** (el mayor impacto en aprendizaje real por dos días) y **vista de maestro** (decide si esto es un juguete personal o una herramienta de taller).

Las tres juntas son menos de una semana y convierten el MVP en algo desplegable en un aula real.

---

## 6. Riesgos vivos

| Riesgo | Estado | Mitigación |
|---|---|---|
| Render 3D no probado en navegador | **abierto** | Verificado por revisión de código. Hay que abrirlo y mirarlo. |
| 2,2 s por jugada de los maestros fuertes | controlado | Profundidad adaptativa. Si molesta, mover el motor a un Web Worker (1 día) libera la interfaz. |
| El comentarista puede resultar repetitivo | parcial | Banco de frases con variantes y límite de 2 comentarios por jugada. A largo plazo, más variantes. |
| `localStorage` se borra por accidente | controlado | El JSON es el formato canónico. Convendría recordar la exportación cada N sesiones. |
| Solo 6 acertijos en el nivel 6 | menor | Las recetas de ganancia material son lentas de generar. Volver a correr el generador con más tiempo lo resuelve. |

---

## 7. Decisiones que siguen esperando tu respuesta

Las mismas cuatro del plan anterior, más una nueva. Son las que más cambiarían el producto:

1. **¿Edad exacta del «primer ciclo»?** Si son 6–8 años, hay que subir la tipografía por defecto y recortar texto. Si son 10–14, está bien como está.
2. **¿Uso individual o de aula?** Si es de aula, la vista de maestro sube a prioridad máxima.
3. **¿Vocabulario del taller?** Si usas términos propios distintos a los míos, se ajustan en un archivo.
4. **¿Cuántos acertijos quieres?** Subir de 96 a 500 es una hora de cómputo.
5. **¿El comentarista debe estar activo por defecto?** Ahora sí. Para un aprendiz muy novato puede ser demasiada información a la vez.

---

## Anexo · Archivos

| Archivo | Qué es |
|---|---|
| `ajedrez-101.html` | La aplicación completa. Doble clic. Sin instalación, sin internet. |
| `PLAN-ESTRATEGICO-AJEDREZ-101.md` | Planificación transdisciplinaria, arquitectura y base de conocimientos |
| `src/maestros.js` | Las 12 personalidades y sus pesos |
| `src/comentarista.js` | Detección de patrones y banco de frases |
| `src/motor.js` | Motor, evaluación con estilo, revisor de jugadas, interfaz `IMotor` |
| `src/contenido.js` | Currículo, 30 principios, aperturas, historia, quiz |
| `src/tablero3d.js` | Tablero y piezas Staunton torneadas por código |
| `src/app.js` | Orquestación, estado, persistencia, accesibilidad |
| `src/generar-acertijos.js` | Generador verificado de acertijos |
| `src/verificar.js` · `src/verificar-nuevas.mjs` | 75 pruebas automatizadas |
| `src/construir.js` | Ensamblador a archivo único |

```bash
npm install chess.js three esbuild
node src/verificar.js && node src/verificar-nuevas.mjs   # 75 pruebas
node src/generar-acertijos.js 20 > src/banco-acertijos.json
node src/construir.js
```

---

### Fuentes

- Documento fuente: *Planificación Anual · Taller de Ajedrez · Primer ciclo*, Sivael Morales
- [Base de datos abierta de Lichess](https://database.lichess.org/) — puzzles CC0, para la expansión de nivel B
- chess.js (BSD-2) · three.js (MIT) · esbuild (MIT)
