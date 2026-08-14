# Contribuir a Ajedrez 101

Gracias por el interés. Este proyecto agradece especialmente las contribuciones de **maestros de ajedrez y docentes**, no solo de programadores: detectar que una explicación confunde a un niño de nueve años vale tanto como arreglar un bug.

## Antes de empezar

```bash
npm install
npm test        # las 75 pruebas deben pasar en verde
```

Si `npm test` falla en `main` recién clonado, abre una incidencia: es un problema del proyecto, no tuyo.

## Los cuatro principios del proyecto

Cualquier contribución debe respetarlos. Si una idea choca con uno de ellos, hablémoslo antes de escribir código.

**1. Local-first, no «cloud opcional».** Cero servidor, cero cuenta, cero telemetría, cero peticiones de red en ejecución. Una dependencia que cargue algo de un CDN se rechaza: rompe el uso sin internet y la promesa de privacidad en un aula con menores.

**2. Trazabilidad pedagógica.** Todo elemento nuevo debe poder responder «¿de qué parte del documento fuente vengo?». Los niveles llevan un campo `origen` justamente para eso. Si no puede responderlo, probablemente sobra.

**3. Nada de contenido de ajedrez escrito a mano.** Las posiciones se generan y se verifican con las reglas oficiales. Un acertijo con solución falsa destruye la confianza del aprendiz de forma irreparable.

**4. Accesibilidad primero.** Toda función nueva debe poder usarse sin ratón y ser comprensible con un lector de pantalla. El 3D es un realce, nunca el único camino.

## Qué es especialmente bienvenido

- **Correcciones pedagógicas.** Si una explicación es imprecisa o confusa para la edad objetivo, dilo. Es la contribución más valiosa.
- **Más acertijos.** `npm run acertijos` regenera el banco. Subir de 96 a 500 es cuestión de tiempo de cómputo.
- **Personalidades de maestros.** Añadir una entrada a `src/maestros.js` con sus pesos. Explica en el PR por qué esos valores reflejan su estilo real.
- **Frases del comentarista.** `src/comentarista.js` tiene un banco ampliable. Cuantas más variantes, menos repetitivo.
- **Traducciones.** Manteniendo la notación local configurable.
- **Pruebas.** Sobre todo de casos límite de las reglas.

## Qué revisar antes de un pull request

- [ ] `npm test` pasa en verde
- [ ] `npm run build` funciona y `node src/comprobar-artefacto.js` no da fallos
- [ ] No has añadido dependencias que carguen algo de la red en ejecución
- [ ] Si tocaste contenido pedagógico, citas la sección del documento de origen
- [ ] Si añadiste una función, es usable sin ratón

## Estilo de código

- Nombres de variables y funciones **en español**, igual que el resto del proyecto. Es deliberado: el público objetivo son docentes hispanohablantes.
- Comentarios que expliquen **por qué**, no qué. El qué ya lo dice el código.
- Sin herramientas de formato automático configuradas. Sigue el estilo del archivo que estés tocando.

## Añadir un maestro: ejemplo

```js
{
  id: 'nimzowitsch', nombre: 'Aron Nimzowitsch', pais: 'Letonia / Dinamarca', años: '1886–1935',
  lema: 'La amenaza es más fuerte que su ejecución.',
  nivelSugerido: 7, prof: 3, error: 0.05,
  consejo: 'Bloquea tus peones y maniobra por detrás. Ataca el centro desde lejos.',
  principio: 'Principio 9 del desarrollo: centraliza todas tus piezas',
  pesos: { asfixia: 2.0, colgadas: 1.8, peones: 1.9, movilidad: 1.5, riesgo: 0.3 },
}
```

Los pesos válidos están documentados en la cabecera de `src/maestros.js`. Todos deben cumplir `0 < w ≤ 3` — hay una prueba que lo comprueba.

## Licencias

Al contribuir aceptas que tu aportación se publique bajo las licencias del proyecto: **MIT** para el código y **CC BY-SA 4.0** para el contenido pedagógico. Consulta `LICENSE` y `LICENSE-CONTENIDO`.

## Código de conducta

Trata a las demás personas con respeto. Este proyecto existe para enseñar ajedrez a niños; que el tono esté a la altura.
