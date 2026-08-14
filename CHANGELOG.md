# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).
Versionado según [SemVer](https://semver.org/lang/es/).

## [1.1.0] — 2026-08-12

### Añadido
- **Retos contra 12 grandes maestros.** Cada uno es un juego distinto de pesos sobre la evaluación, no el mismo motor con distinta profundidad. Catorce dimensiones de estilo (`sacrificio`, `asfixia`, `reyRival`, `colgadas`…), cada una anclada a un principio del documento fuente.
- **Comentarista experto local.** Detecta horquillas, piezas colgadas, dama temprana, enroque, actividad del rey en el final y calidad objetiva de la jugada. Cada comentario cita el principio del taller que aplica. Salida en texto y voz opcional mediante la síntesis del navegador.
- Récord personal contra cada maestro, guardado en el progreso.
- 28 pruebas nuevas, incluidas pruebas de falsedad del comentarista.

### Cambiado
- La evaluación del motor se reescribió en una sola pasada sin reservas de memoria. **De 13 s a 2,2 s por jugada** en el peor caso: la versión inicial habría congelado el navegador.
- Quiescencia acotada a 2 plies y profundidad adaptativa (se recorta un ply si hay más de 40 jugadas legales).
- El umbral de acertijos del nivel 6 baja de 6 a 5 para dejar holgura.
- Los scripts de compilación y verificación pasan a ESM.

### Corregido
- El comentarista decía «el rey debe estar activo» solo en la cita del principio, no en el texto visible.

## [1.0.0] — 2026-08-11

### Añadido
- Tablero 3D con piezas Staunton torneadas por código (`LatheGeometry`), cámara orbital y vista cenital.
- Reglas oficiales completas mediante chess.js: enroque, captura al paso, coronación, ahogado, triple repetición, regla de 50 jugadas.
- Tabla de notación oficial en el panel izquierdo, en español (R D T A C) o internacional (K Q R B N).
- Currículo de 10 niveles con los 30 principios transcritos del documento fuente y trazabilidad a su sección de origen.
- **96 acertijos generados por búsqueda y verificados**, con solución única garantizada: mate en 1, mate en 2 forzado y ganancia material.
- Motor con 10 perfiles de fuerza graduada, del *Aprendiz* al *Gran Maestro*, que comete errores humanos plausibles.
- Revisor de jugadas que cuantifica la pérdida en centipeones a partir del nivel 5.
- Quiz de 48 preguntas ligadas a los principios.
- Sección de historia: 6 eras y 13 figuras, cada una ligada a un principio.
- Progreso local con exportación e importación en JSON; partidas guardadas en PGN estándar.
- Bitácora de reflexión del aprendiz (evaluación formativa del documento).
- Accesibilidad: entrada de jugadas por texto, navegación por teclado, `aria-live`, alto contraste, tipografía para dislexia, escala de texto y respeto de `prefers-reduced-motion`.
- 47 pruebas automatizadas.

### Corregido durante el desarrollo
- Los acertijos de ganancia material no comprobaban las recapturas: parecía que ganabas una torre y el rival la recuperaba. Se añadió búsqueda de quiescencia a la generación y a la verificación.
- chess.js v1 lanza excepción ante jugada ilegal en vez de devolver `null`. Sin capturarla, la app habría roto en producción.
