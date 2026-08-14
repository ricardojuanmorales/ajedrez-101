/**
 * maestros.js — Personalidades de los grandes maestros.
 *
 * Cada maestro no es "el mismo motor más débil": es un juego distinto de pesos
 * sobre la función de evaluación. Tal paga material por ataque; Capablanca
 * cambia piezas y corre al final; Karpov le quita casillas al rival; Petrosián
 * elimina toda debilidad antes de mirar al rey.
 *
 * Cada peso está anclado a un principio del documento fuente, de modo que
 * jugar contra un maestro es practicar ese principio.
 */

/**
 * Pesos disponibles (1.0 = comportamiento neutro del motor base):
 *   material     — cuánto le importa el material
 *   centro       — control del centro del tablero (apertura, principio 8)
 *   desarrollo   — sacar piezas pronto (apertura, principios 2 y 3)
 *   reyRival     — ganas por atacar al rey contrario (desarrollo, principio 8)
 *   reySeguro    — cuánto valora su propia seguridad (apertura, principio 7)
 *   movilidad    — casillas propias disponibles (desarrollo, principio 9)
 *   asfixia      — penaliza la movilidad del RIVAL (el método Karpov)
 *   colgadas     — castigo por dejar piezas sin defender (desarrollo, principio 3)
 *   ataqueColgadas — premio por atacar piezas sin defender (desarrollo, principio 7)
 *   cambios      — tendencia a cambiar piezas (desarrollo, principio 2)
 *   final        — prisa por llegar al final del juego (final, principio 4)
 *   peones       — cuida la estructura de peones (apertura, principio 5)
 *   sacrificio   — descuento que aplica al material entregado si hay ataque
 *   riesgo       — desviación deliberada de la mejor jugada por complicar
 */
export const MAESTROS_JUGABLES = [
  {
    id: 'morphy', nombre: 'Paul Morphy', pais: 'Estados Unidos', años: '1837–1884',
    lema: 'Desarrolla todo y abre líneas contra el rey que no enrocó.',
    nivelSugerido: 3, prof: 2, error: 0.16,
    consejo: 'Va a sacar todas sus piezas antes que tú. Si te retrasas en el desarrollo, te castiga. Enroca temprano.',
    principio: 'Principios 2, 3 y 7 de apertura',
    pesos: { desarrollo: 3.0, centro: 1.6, reyRival: 1.8, movilidad: 1.5, material: 0.85, sacrificio: 0.55, reySeguro: 0.9 },
  },
  {
    id: 'steinitz', nombre: 'Wilhelm Steinitz', pais: 'Austria / EE.UU.', años: '1836–1900',
    lema: 'No ataques hasta que la posición te dé derecho a atacar.',
    nivelSugerido: 4, prof: 2, error: 0.13,
    consejo: 'Acumula ventajas pequeñas y no se precipita. Gánale creando una debilidad permanente en su campo.',
    principio: 'Principio 1 del desarrollo: estrategia específica',
    pesos: { material: 1.35, peones: 2.0, colgadas: 1.8, reySeguro: 1.5, centro: 1.3, riesgo: 0.4, sacrificio: 1.4 },
  },
  {
    id: 'capablanca', nombre: 'José Raúl Capablanca', pais: 'Cuba', años: '1888–1942',
    lema: 'Simplifica. En el final, la verdad se ve sola.',
    nivelSugerido: 6, prof: 3, error: 0.07,
    consejo: 'Cambiará piezas en cuanto pueda para llevarte a un final. Si vas a perder material, no dejes que llegue allí.',
    principio: 'Principios 2 y 4 del final del juego',
    pesos: { material: 1.25, cambios: 2.2, final: 2.4, peones: 1.7, movilidad: 1.2, riesgo: 0.35, sacrificio: 1.5 },
  },
  {
    id: 'alekhine', nombre: 'Alexander Alekhine', pais: 'Rusia / Francia', años: '1892–1946',
    lema: 'La combinación no se inventa: se prepara desde la apertura.',
    nivelSugerido: 6, prof: 3, error: 0.07,
    consejo: 'Coloca las piezas apuntando a tu rey y luego calcula una combinación larga. Vigila tus piezas desprotegidas.',
    principio: 'Principio 5 del desarrollo: atacar con más de una pieza',
    pesos: { reyRival: 2.0, ataqueColgadas: 1.9, desarrollo: 1.6, movilidad: 1.4, sacrificio: 0.7, material: 0.95 },
  },
  {
    id: 'botvinnik', nombre: 'Mikhail Botvinnik', pais: 'URSS', años: '1911–1995',
    lema: 'Un plan concreto, ejecutado sin desviarse.',
    nivelSugerido: 7, prof: 3, error: 0.05,
    consejo: 'Juega sin errores y sin sorpresas. Para ganarle necesitas un plan tan claro como el suyo.',
    principio: 'Principio 1 del desarrollo: flexible, específica y corta',
    pesos: { material: 1.15, centro: 1.6, peones: 1.6, movilidad: 1.4, colgadas: 1.5, riesgo: 0.3 },
  },
  {
    id: 'tal', nombre: 'Mikhail Tal', pais: 'URSS (Letonia)', años: '1936–1992',
    lema: 'Hay que llevar al rival a un bosque oscuro donde 2+2 = 5.',
    nivelSugerido: 5, prof: 2, error: 0.18,
    consejo: 'Va a sacrificar material para complicar. No aceptes todo por avaricia: calcula. Si sobrevives al ataque, ganas.',
    principio: 'Principio 10 de apertura, leído al revés: sacrifica CON razón',
    pesos: { sacrificio: 0.35, reyRival: 2.6, movilidad: 1.8, material: 0.7, riesgo: 2.2, reySeguro: 0.65, desarrollo: 1.4 },
  },
  {
    id: 'petrosian', nombre: 'Tigran Petrosián', pais: 'URSS (Armenia)', años: '1929–1984',
    lema: 'Elimino la amenaza antes de que exista.',
    nivelSugerido: 7, prof: 3, error: 0.05,
    consejo: 'Es casi imposible atacarle: cierra todas las puertas antes de que llames. Gánale por acumulación paciente.',
    principio: 'Principio 3 del desarrollo: evita piezas desprotegidas',
    pesos: { reySeguro: 2.6, colgadas: 2.4, material: 1.2, peones: 1.7, riesgo: 0.2, reyRival: 0.6, cambios: 1.4 },
  },
  {
    id: 'fischer', nombre: 'Bobby Fischer', pais: 'Estados Unidos', años: '1943–2008',
    lema: 'Me gusta el momento en que le rompo el ego a un hombre.',
    nivelSugerido: 8, prof: 3, error: 0.02,
    consejo: 'Precisión total: casi no comete errores. Cualquier imprecisión tuya la convierte en ventaja permanente.',
    principio: 'Todos los principios de apertura, sin excepción',
    pesos: { material: 1.2, centro: 1.5, desarrollo: 1.5, movilidad: 1.5, colgadas: 1.6, reySeguro: 1.3, riesgo: 0.25 },
  },
  {
    id: 'karpov', nombre: 'Anatoly Karpov', pais: 'URSS / Rusia', años: '1951–',
    lema: 'No hace falta atacar: basta con quitarle todas las casillas útiles.',
    nivelSugerido: 8, prof: 3, error: 0.03,
    consejo: 'Te irá quitando espacio hasta que no tengas jugadas buenas. Busca cambios activos antes de quedarte sin aire.',
    principio: 'Principio 9 del desarrollo: centraliza todas tus piezas',
    pesos: { asfixia: 2.8, movilidad: 1.7, material: 1.2, peones: 1.5, colgadas: 1.6, riesgo: 0.25, reySeguro: 1.4 },
  },
  {
    id: 'kasparov', nombre: 'Garry Kasparov', pais: 'URSS / Rusia', años: '1963–',
    lema: 'La iniciativa vale más que un peón.',
    nivelSugerido: 9, prof: 3, error: 0.02,
    consejo: 'Presión constante desde la primera jugada. Si le das una casilla, la ocupa. Defiéndete con contraataque.',
    principio: 'Principio 8 del desarrollo: con ventaja, ataca al rey',
    pesos: { reyRival: 2.2, movilidad: 1.9, desarrollo: 1.8, centro: 1.7, sacrificio: 0.65, material: 0.95, riesgo: 1.3 },
  },
  {
    id: 'polgar', nombre: 'Judit Polgár', pais: 'Hungría', años: '1976–',
    lema: 'Ataca con todo lo que tengas, y ten más de lo que crees.',
    nivelSugerido: 8, prof: 3, error: 0.04,
    consejo: 'Táctica agresiva y muy directa. Cualquier pieza tuya desprotegida es una invitación.',
    principio: 'Principio 7 del desarrollo: ataca piezas desprotegidas',
    pesos: { ataqueColgadas: 2.4, reyRival: 2.1, movilidad: 1.6, desarrollo: 1.6, sacrificio: 0.7, riesgo: 1.2 },
  },
  {
    id: 'carlsen', nombre: 'Magnus Carlsen', pais: 'Noruega', años: '1990–',
    lema: 'Sigo jugando hasta que el rival se equivoca. Siempre se equivoca.',
    nivelSugerido: 10, prof: 3, error: 0.0,
    consejo: 'No concede tablas. Exprime posiciones muertas durante cien jugadas. Precisión hasta el final.',
    principio: 'Principios 2 y 3 del final del juego',
    pesos: { final: 1.9, movilidad: 1.8, asfixia: 1.9, material: 1.15, peones: 1.5, colgadas: 1.5, riesgo: 0.15 },
  },
];

export const porId = id => MAESTROS_JUGABLES.find(m => m.id === id);
