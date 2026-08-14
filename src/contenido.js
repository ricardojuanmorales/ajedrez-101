/**
 * contenido.js — Base de conocimientos pedagógica de Ajedrez 101
 * Derivada de: "Planificación Anual · Taller de Ajedrez · Primer ciclo" (Sivael Morales)
 * Todo el texto de los 30 principios es transcripción fiel del documento fuente.
 */

// ─────────────────────────────────────────────────────────────
// LOS 30 PRINCIPIOS (transcripción literal del documento)
// ─────────────────────────────────────────────────────────────
export const PRINCIPIOS = {
  apertura: {
    titulo: 'Los 10 principios de apertura',
    lista: [
      'Abre el partido con un peón central.',
      'Desarrolla el partido con amenazas.',
      'Sacar caballo antes que al alfil.',
      'No muevas la misma pieza dos veces, si puedes ayúdala con otra pieza.',
      'Mueve los menos peones posibles.',
      'No saques la reina muy temprano en el partido.',
      'Enroca lo antes posible, preferiblemente del lado del rey.',
      'Juega para tomar control del centro del tablero.',
      'Trata de mantener aunque sea un peón en el centro del tablero.',
      'No sacrifiques piezas sin una buena razón.',
    ],
  },
  desarrollo: {
    titulo: 'Los 10 principios del desarrollo',
    lista: [
      'La estrategia debe ser flexible, específica y corta.',
      'Cuando llevas ventaja de piezas, cambia piezas por sus equivalentes en valor.',
      'Evita tener piezas desprotegidas.',
      'No saques al rey.',
      'Todas las combinaciones de ataque están basadas en atacar con más de una pieza.',
      'Cuando el tablero está muy trabado, cambia piezas.',
      'Ataca piezas desprotegidas.',
      'En caso de llevar ventaja en la posición de las fichas, ataca al rey.',
      'En caso de igualdad de posición, centraliza la acción de todas tus piezas.',
      'En caso de estar en desventaja de posición, la mejor defensa es el contraataque, si es posible.',
    ],
  },
  final: {
    titulo: 'Los 10 principios del final del juego',
    lista: [
      'Para ganar sin peones tienes que tener una ventaja de una torre, o un caballo y un alfil.',
      'El rey debe estar activo al final del juego.',
      'Los peones deben ser llevados hasta el final del tablero.',
      'Los finales más simples son con peones.',
      'Si llevas un peón de ventaja, cambia piezas pero no peones.',
      'No posiciones los peones en el mismo color que tu alfil.',
      'Los alfiles son más útiles que los caballos al final del juego.',
      'Usualmente es beneficioso cambiar un peón por tener la torre en la séptima fila.',
      'Las torres deben estar detrás de los peones adelantados.',
      'Bloquea los peones adelantados del oponente con tu rey.',
    ],
  },
};

// ─────────────────────────────────────────────────────────────
// CURRÍCULO DE 10 NIVELES
// Cada nivel declara su origen en el documento (trazabilidad pedagógica),
// la fuerza del motor rival y los criterios de dominio (evaluación formativa).
// ─────────────────────────────────────────────────────────────
export const NIVELES = [
  {
    n: 1, nombre: 'El tablero y la notación',
    estacion: 'Verano', origen: 'Objetivos específicos · Lectura y escritura del ajedrez',
    meta: 'Nombrar cualquier casilla y leer una jugada escrita.',
    ideas: [
      'El tablero tiene 64 casillas: 8 columnas (a–h) y 8 filas (1–8).',
      'Cada casilla tiene un nombre único: columna + fila. Ejemplo: e4.',
      'Las blancas siempre empiezan. La casilla h1 debe ser clara.',
      'Escribir una jugada: la inicial de la pieza + la casilla de destino.',
    ],
    dominio: { acertijos: 0, partidas: 0, quiz: 4 },
    motor: null,
  },
  {
    n: 2, nombre: 'Movimiento y valor de las piezas',
    estacion: 'Verano', origen: 'Objetivos específicos · Movimiento de las piezas y sus valores',
    meta: 'Mover cada pieza correctamente y saber cuánto vale.',
    ideas: [
      'Peón = 1 · Caballo = 3 · Alfil = 3 · Torre = 5 · Dama = 9. El rey no tiene precio.',
      'El caballo es la única pieza que salta sobre otras.',
      'El alfil nunca cambia de color de casilla en toda la partida.',
      'La dama combina el movimiento de la torre y el del alfil.',
    ],
    dominio: { acertijos: 0, partidas: 0, quiz: 5 },
    motor: null,
  },
  {
    n: 3, nombre: 'Reglas generales y especiales',
    estacion: 'Verano', origen: 'Objetivos específicos · Reglas generales / Reglas especiales',
    meta: 'Usar el enroque, la captura al paso y la coronación sin dudar.',
    ideas: [
      'Enroque: rey y torre a la vez. No se puede enrocar en jaque, ni pasando por casilla atacada, ni si ya se movieron.',
      'Captura al paso: solo inmediatamente después de que un peón avance dos casillas.',
      'Coronación: el peón que llega al final se convierte en la pieza que elijas (casi siempre dama).',
      'Tablas por ahogado: sin jaque y sin jugada legal, la partida es empate.',
    ],
    dominio: { acertijos: 0, partidas: 1, quiz: 5 },
    motor: 1,
  },
  {
    n: 4, nombre: 'Jaque y mates elementales',
    estacion: 'Verano', origen: 'Objetivos específicos · Jaque mate con diferentes combinaciones de piezas',
    meta: 'Dar mate en una jugada y reconocer el patrón de la red de mate.',
    ideas: [
      'Jaque mate = el rey está atacado y no hay forma de salvarlo.',
      'Mate con dama y torre: se empuja al rey contra el borde en escalera.',
      'Mate con dos torres: una corta la fila, la otra da mate.',
      'Antes de dar mate, cuenta las casillas de escape del rey rival.',
    ],
    dominio: { acertijos: 5, partidas: 1, quiz: 4 },
    motor: 1,
  },
  {
    n: 5, nombre: 'Los 10 principios de apertura',
    estacion: 'Verano', origen: 'Contenidos · Los 10 principios de apertura',
    meta: 'Salir de la apertura con el centro disputado, las piezas fuera y el rey enrocado.',
    ideas: PRINCIPIOS.apertura.lista.slice(0, 5),
    principios: 'apertura',
    dominio: { acertijos: 5, partidas: 2, quiz: 5 },
    motor: 2,
  },
  {
    n: 6, nombre: 'Salidas clásicas',
    estacion: 'Otoño', origen: 'Objetivos específicos · Salidas clásicas',
    meta: 'Reconocer y jugar las primeras jugadas de las aperturas más conocidas.',
    ideas: [
      'Una apertura no es una receta de memoria: es un plan con nombre.',
      'Las aperturas abiertas (1.e4 e5) enseñan táctica; las cerradas (1.d4 d5), estrategia.',
      'Estudia una apertura con blancas y una respuesta a 1.e4 y a 1.d4. Nada más.',
    ],
    dominio: { acertijos: 5, partidas: 2, quiz: 5 },
    motor: 3,
  },
  {
    n: 7, nombre: 'Táctica: combinaciones simples',
    estacion: 'Otoño', origen: 'Objetivos generales · Tácticas básicas y combinaciones simples',
    meta: 'Ver la horquilla, la clavada y el ataque doble antes de mover.',
    ideas: [
      'Horquilla: una pieza ataca dos a la vez. El caballo es el rey de la horquilla.',
      'Clavada: una pieza no puede moverse porque detrás está el rey o algo valioso.',
      'Rayos X (enfilada): atacas dos piezas en línea; la de adelante se mueve y cae la de atrás.',
      'Toda combinación de ataque usa más de una pieza (principio 5 del desarrollo).',
    ],
    dominio: { acertijos: 8, partidas: 3, quiz: 5 },
    motor: 4,
  },
  {
    n: 8, nombre: 'Los 10 principios del desarrollo',
    estacion: 'Invierno', origen: 'Contenidos · Los 10 principios del desarrollo',
    meta: 'Formular un plan corto y específico, y ejecutarlo por tres jugadas seguidas.',
    ideas: PRINCIPIOS.desarrollo.lista.slice(0, 5),
    principios: 'desarrollo',
    dominio: { acertijos: 8, partidas: 3, quiz: 5 },
    motor: 6,
  },
  {
    n: 9, nombre: 'Los 10 principios del final',
    estacion: 'Invierno', origen: 'Contenidos · Los 10 principios del final del juego',
    meta: 'Convertir un peón de ventaja en victoria.',
    ideas: PRINCIPIOS.final.lista.slice(0, 5),
    principios: 'final',
    dominio: { acertijos: 8, partidas: 3, quiz: 5 },
    motor: 7,
  },
  {
    n: 10, nombre: 'Evaluación y juego completo',
    estacion: 'Primavera', origen: 'Objetivos generales · Criterios de evaluación del juego',
    meta: 'Evaluar una posición en voz alta: material, seguridad del rey, estructura y actividad.',
    ideas: [
      'Los cuatro criterios: material, seguridad del rey, estructura de peones, actividad de las piezas.',
      'Evaluar es decidir cuál de los cuatro pesa más EN ESTA posición.',
      'Después de cada partida, anota tu peor jugada y por qué la hiciste.',
      'Resolución de problemas complejos: ver más allá de lo evidente (Primavera).',
    ],
    dominio: { acertijos: 10, partidas: 4, quiz: 5 },
    motor: 9,
  },
];

// ─────────────────────────────────────────────────────────────
// SALIDAS CLÁSICAS (validadas con chess.js en tiempo de compilación)
// ─────────────────────────────────────────────────────────────
export const APERTURAS = [
  { nombre: 'Apertura Italiana', jugadas: ['e4','e5','Nf3','Nc6','Bc4'], familia: 'Abierta',
    idea: 'El alfil apunta a f7, el punto más débil del rival. Desarrollo rápido y enroque temprano.' },
  { nombre: 'Apertura Española (Ruy López)', jugadas: ['e4','e5','Nf3','Nc6','Bb5'], familia: 'Abierta',
    idea: 'Presiona el caballo que defiende el peón de e5. La apertura más estudiada de la historia.' },
  { nombre: 'Apertura Escocesa', jugadas: ['e4','e5','Nf3','Nc6','d4'], familia: 'Abierta',
    idea: 'Abre el centro de inmediato. Ideal para quien quiere táctica desde la jugada 3.' },
  { nombre: 'Gambito de Rey', jugadas: ['e4','e5','f4'], familia: 'Abierta',
    idea: 'Ofrece un peón por el centro y la iniciativa. Romántica y peligrosa para ambos.' },
  { nombre: 'Defensa Siciliana', jugadas: ['e4','c5'], familia: 'Semiabierta',
    idea: 'La respuesta más combativa a 1.e4. Cambia un peón de flanco por uno central.' },
  { nombre: 'Defensa Francesa', jugadas: ['e4','e6'], familia: 'Semiabierta',
    idea: 'Sólida y cerrada. El precio: el alfil de casillas claras queda encerrado.' },
  { nombre: 'Defensa Caro-Kann', jugadas: ['e4','c6'], familia: 'Semiabierta',
    idea: 'Como la Francesa pero sin encerrar el alfil. Estructura de peones muy sana.' },
  { nombre: 'Defensa Escandinava', jugadas: ['e4','d5'], familia: 'Semiabierta',
    idea: 'Choca en el centro de una vez. Fácil de aprender, pero saca la dama temprano (ojo con el principio 6).' },
  { nombre: 'Gambito de Dama', jugadas: ['d4','d5','c4'], familia: 'Cerrada',
    idea: 'No es un gambito real: el peón se puede recuperar. Busca dominar el centro con peones.' },
  { nombre: 'Defensa India de Rey', jugadas: ['d4','Nf6','c4','g6'], familia: 'Cerrada',
    idea: 'Cede el centro para atacarlo después con piezas y con un ataque al rey por el flanco.' },
];

// ─────────────────────────────────────────────────────────────
// HISTORIA Y GRANDES MAESTROS
// ─────────────────────────────────────────────────────────────
export const HISTORIA = [
  { era: 'Orígenes (siglo VI–XV)', texto:
    'El ajedrez nace en la India como chaturanga, pasa a Persia (shatranj) y llega a Europa con la expansión islámica por al-Ándalus. En la España del siglo XV la reina adquiere su movimiento moderno —el más poderoso del tablero— y el juego se acelera hasta volverse el que conocemos hoy.' },
  { era: 'La era romántica (1750–1880)', texto:
    'Se juega para atacar: sacrificios, gambitos y mates espectaculares. Philidor declara que "los peones son el alma del ajedrez". Paul Morphy, de Nueva Orleans, deslumbra a Europa con un juego de desarrollo rápido que hoy seguimos enseñando como modelo.' },
  { era: 'La escuela científica (1880–1935)', texto:
    'Wilhelm Steinitz sostiene que el ataque debe ganarse acumulando pequeñas ventajas, no improvisarse. Nace la evaluación posicional. Después los hipermodernos (Nimzowitsch, Réti) proponen lo contrario: controlar el centro desde lejos, con piezas en vez de peones.' },
  { era: 'La era soviética (1948–1972)', texto:
    'La URSS convierte el ajedrez en política de Estado y domina el mundo durante décadas: Botvinnik el metódico, Smyslov el armónico, Tal el mago del sacrificio, Petrosian el defensor profético. Se sistematiza el entrenamiento como disciplina.' },
  { era: 'Fischer y la Guerra Fría (1972)', texto:
    'Bobby Fischer rompe la hegemonía soviética en Reikiavik y convierte una partida de ajedrez en noticia de primera plana mundial. Su preparación obsesiva marca el estándar profesional moderno.' },
  { era: 'La era de las máquinas (1997–hoy)', texto:
    'En 1997 Deep Blue vence a Kasparov y cambia la pregunta: ya no es quién juega mejor, sino qué podemos aprender de la máquina. En 2017 AlphaZero aprende solo, sin libros de apertura, y redescubre en horas ideas que a los humanos nos costaron siglos.' },
];

export const MAESTROS = [
  { nombre: 'Wilhelm Steinitz', pais: 'Austria / EE.UU.', años: '1836–1900', titulo: '1er campeón mundial (1886–1894)',
    aporte: 'Fundó el ajedrez posicional: el ataque solo funciona si la posición lo justifica.',
    principio: 'desarrollo' },
  { nombre: 'Emanuel Lasker', pais: 'Alemania', años: '1868–1941', titulo: 'Campeón mundial 1894–1921 (27 años, récord)',
    aporte: 'Matemático y filósofo. Entendió el ajedrez como lucha psicológica entre dos personas.',
    principio: 'desarrollo' },
  { nombre: 'José Raúl Capablanca', pais: 'Cuba', años: '1888–1942', titulo: 'Campeón mundial 1921–1927',
    aporte: 'La "máquina de jugar ajedrez". Claridad y sencillez absolutas, sobre todo en los finales.',
    principio: 'final' },
  { nombre: 'Alexander Alekhine', pais: 'Rusia / Francia', años: '1892–1946', titulo: 'Campeón mundial 1927–35 y 1937–46',
    aporte: 'Combinaciones de una profundidad sin precedentes, construidas desde la preparación.',
    principio: 'apertura' },
  { nombre: 'Mikhail Botvinnik', pais: 'URSS', años: '1911–1995', titulo: 'Campeón mundial en tres periodos entre 1948 y 1963',
    aporte: 'Creó el método científico de entrenamiento y la escuela soviética que formó generaciones.',
    principio: 'desarrollo' },
  { nombre: 'Mikhail Tal', pais: 'URSS (Letonia)', años: '1936–1992', titulo: 'Campeón mundial 1960–1961',
    aporte: 'El mago de Riga. Sacrificaba material por complicaciones que nadie sabía calcular.',
    principio: 'desarrollo' },
  { nombre: 'Bobby Fischer', pais: 'EE.UU.', años: '1943–2008', titulo: 'Campeón mundial 1972–1975',
    aporte: 'Precisión total y preparación obsesiva. Inventó además el ajedrez aleatorio (Chess960).',
    principio: 'apertura' },
  { nombre: 'Anatoly Karpov', pais: 'URSS / Rusia', años: '1951–', titulo: 'Campeón mundial 1975–1985',
    aporte: 'El arte de asfixiar: le quita al rival todas las casillas útiles antes de atacar.',
    principio: 'desarrollo' },
  { nombre: 'Garry Kasparov', pais: 'URSS / Rusia', años: '1963–', titulo: 'Campeón mundial 1985–2000',
    aporte: 'Agresividad y preparación de apertura industrial. Nº1 del mundo durante 20 años.',
    principio: 'apertura' },
  { nombre: 'Judit Polgár', pais: 'Hungría', años: '1976–', titulo: 'La jugadora más fuerte de la historia',
    aporte: 'Nunca jugó torneos femeninos. Llegó al top-10 mundial absoluto y venció a nueve campeones del mundo.',
    principio: 'desarrollo' },
  { nombre: 'Viswanathan Anand', pais: 'India', años: '1969–', titulo: 'Campeón mundial 2007–2013',
    aporte: 'Velocidad de cálculo legendaria. Desató el boom del ajedrez en India.',
    principio: 'apertura' },
  { nombre: 'Magnus Carlsen', pais: 'Noruega', años: '1990–', titulo: 'Campeón mundial 2013–2023',
    aporte: 'Exprime posiciones aparentemente muertas hasta ganarlas. Máximo Elo de la historia.',
    principio: 'final' },
  { nombre: 'Gukesh Dommaraju', pais: 'India', años: '2006–', titulo: 'Campeón mundial desde 2024',
    aporte: 'El campeón mundial más joven de la historia, con 18 años.',
    principio: 'desarrollo' },
];

// ─────────────────────────────────────────────────────────────
// QUIZ (evaluación formativa por nivel)
// ─────────────────────────────────────────────────────────────
export const QUIZ = {
  1: [
    { p: '¿Cuántas casillas tiene el tablero?', o: ['32', '64', '81', '100'], r: 1 },
    { p: 'La casilla de la esquina derecha del jugador de blancas debe ser…', o: ['Oscura', 'Clara', 'Da igual', 'Verde'], r: 1 },
    { p: 'En "e4", ¿qué es la e?', o: ['La fila', 'La columna', 'La pieza', 'El turno'], r: 1 },
    { p: '¿Quién mueve primero?', o: ['Las negras', 'Las blancas', 'Se sortea', 'El que tenga más piezas'], r: 1 },
    { p: 'Una jugada escrita "Ae2" mueve…', o: ['Un alfil a e2', 'Un peón a e2', 'La dama a e2', 'La torre a e2'], r: 0 },
  ],
  2: [
    { p: '¿Cuánto vale una torre?', o: ['1', '3', '5', '9'], r: 2 },
    { p: '¿Qué pieza puede saltar sobre otras?', o: ['El alfil', 'La torre', 'El caballo', 'La dama'], r: 2 },
    { p: 'Un alfil que empieza en casilla clara…', o: ['Puede ir a cualquier casilla', 'Solo pisa casillas claras', 'Cambia de color al capturar', 'Solo pisa casillas oscuras'], r: 1 },
    { p: 'La dama se mueve como…', o: ['Torre + caballo', 'Alfil + caballo', 'Torre + alfil', 'Solo en diagonal'], r: 2 },
    { p: 'Cambiar un caballo por una torre significa…', o: ['Ganas 2 puntos', 'Pierdes 2 puntos', 'Es igual', 'Ganas 5 puntos'], r: 0 },
  ],
  3: [
    { p: '¿Se puede enrocar estando en jaque?', o: ['Sí', 'No', 'Solo el corto', 'Solo el largo'], r: 1 },
    { p: 'La captura al paso se puede hacer…', o: ['Cuando quieras', 'Solo inmediatamente después', 'Solo con la dama', 'Nunca'], r: 1 },
    { p: 'Un peón que corona puede convertirse en…', o: ['Solo dama', 'Dama, torre, alfil o caballo', 'Cualquier pieza incluido el rey', 'Otro peón'], r: 1 },
    { p: 'Sin jaque y sin jugadas legales, la partida es…', o: ['Victoria', 'Derrota', 'Tablas por ahogado', 'Se repite'], r: 2 },
    { p: 'En el enroque corto, ¿a qué casilla va el rey blanco?', o: ['g1', 'c1', 'f1', 'h1'], r: 0 },
  ],
  4: [
    { p: 'Jaque mate significa que el rey…', o: ['Está atacado', 'Está atacado y no puede salvarse', 'Se puede capturar', 'Debe moverse'], r: 1 },
    { p: 'Para dar mate con dos torres se usa…', o: ['El centro', 'La escalera hacia el borde', 'El enroque', 'Un peón'], r: 1 },
    { p: 'Antes de buscar mate conviene contar…', o: ['Tus piezas', 'Las casillas de escape del rey rival', 'Los peones', 'El tiempo'], r: 1 },
    { p: 'Con solo rey y un caballo contra rey se puede dar mate…', o: ['Siempre', 'Nunca', 'A veces', 'En 10 jugadas'], r: 1 },
  ],
  5: [
    { p: 'Según el principio 1, la partida se abre con…', o: ['Un caballo', 'Un peón central', 'La dama', 'La torre'], r: 1 },
    { p: '¿Qué se saca antes según el principio 3?', o: ['El alfil', 'El caballo', 'La dama', 'La torre'], r: 1 },
    { p: 'Sacar la dama muy temprano es…', o: ['Recomendado', 'Un error según el principio 6', 'Obligatorio', 'Indiferente'], r: 1 },
    { p: 'El enroque conviene hacerlo…', o: ['Lo antes posible, del lado del rey', 'Al final', 'Nunca', 'Solo del lado de la dama'], r: 0 },
    { p: 'Mover la misma pieza dos veces en la apertura…', o: ['Gana tiempo', 'Pierde tiempo de desarrollo', 'Es neutral', 'Es obligatorio'], r: 1 },
  ],
  6: [
    { p: '1.e4 e5 2.Cf3 Cc6 3.Ab5 es la…', o: ['Italiana', 'Española', 'Escocesa', 'Siciliana'], r: 1 },
    { p: '1.e4 c5 es la…', o: ['Francesa', 'Siciliana', 'Caro-Kann', 'Escandinava'], r: 1 },
    { p: 'En la Italiana el alfil de c4 apunta a…', o: ['e5', 'f7', 'd5', 'h7'], r: 1 },
    { p: 'El problema principal de la Defensa Francesa es…', o: ['El rey', 'El alfil de casillas claras encerrado', 'La dama', 'Las torres'], r: 1 },
    { p: '¿Cuántas aperturas conviene estudiar al principio?', o: ['Todas', 'Una con blancas y una respuesta a cada primera jugada', 'Veinte', 'Ninguna'], r: 1 },
  ],
  7: [
    { p: 'Una pieza que ataca dos a la vez hace una…', o: ['Clavada', 'Horquilla', 'Enfilada', 'Desviación'], r: 1 },
    { p: 'La clavada inmoviliza una pieza porque detrás está…', o: ['Un peón', 'Algo más valioso o el rey', 'La pared', 'Nada'], r: 1 },
    { p: 'Según el principio 5 del desarrollo, todo ataque necesita…', o: ['Una pieza', 'Más de una pieza', 'La dama', 'Sacrificar'], r: 1 },
    { p: 'La pieza más peligrosa para dar horquillas es…', o: ['La torre', 'El caballo', 'El alfil', 'El peón'], r: 1 },
    { p: 'Las piezas desprotegidas…', o: ['Son seguras', 'Son el blanco natural de la táctica', 'No importan', 'Defienden mejor'], r: 1 },
  ],
  8: [
    { p: 'La estrategia debe ser…', o: ['Larga y vaga', 'Flexible, específica y corta', 'Secreta', 'Improvisada'], r: 1 },
    { p: 'Con ventaja de material conviene…', o: ['Cambiar piezas equivalentes', 'Evitar todos los cambios', 'Sacrificar', 'Enrocar otra vez'], r: 0 },
    { p: 'Con el tablero muy trabado conviene…', o: ['Esperar', 'Cambiar piezas', 'Sacar el rey', 'Coronar'], r: 1 },
    { p: 'En desventaja de posición, la mejor defensa es…', o: ['Rendirse', 'El contraataque si es posible', 'Cambiar la dama', 'Esperar'], r: 1 },
    { p: 'Con igualdad de posición conviene…', o: ['Atacar al rey', 'Centralizar todas las piezas', 'Cambiar todo', 'Mover peones'], r: 1 },
  ],
  9: [
    { p: 'En el final, el rey debe estar…', o: ['Escondido', 'Activo', 'Enrocado', 'En la primera fila'], r: 1 },
    { p: 'Con un peón de ventaja conviene…', o: ['Cambiar peones', 'Cambiar piezas pero no peones', 'No cambiar nada', 'Sacrificar el peón'], r: 1 },
    { p: 'Las torres deben colocarse…', o: ['Delante de los peones pasados', 'Detrás de los peones pasados', 'En el centro', 'En la octava'], r: 1 },
    { p: 'Con alfil, los peones propios van…', o: ['En el color del alfil', 'En el color contrario al alfil', 'Da igual', 'Todos en el centro'], r: 1 },
    { p: 'Al final del juego suelen ser más útiles…', o: ['Los caballos', 'Los alfiles', 'Iguales', 'Los peones dobles'], r: 1 },
  ],
  10: [
    { p: 'Los cuatro criterios de evaluación son material, seguridad del rey, actividad y…', o: ['Tiempo', 'Estructura de peones', 'Elo', 'Suerte'], r: 1 },
    { p: 'Evaluar una posición es…', o: ['Contar piezas', 'Decidir qué criterio pesa más aquí', 'Calcular 10 jugadas', 'Consultar el motor'], r: 1 },
    { p: 'Después de cada partida conviene…', o: ['Jugar otra de una vez', 'Anotar tu peor jugada y por qué', 'Olvidarla', 'Cambiar de apertura'], r: 1 },
    { p: 'Estar un peón arriba con las damas en el tablero…', o: ['Siempre gana', 'No siempre: la seguridad del rey puede pesar más', 'Es igual', 'Es tablas'], r: 1 },
    { p: 'Ver "más allá de lo evidente" significa…', o: ['Jugar rápido', 'Buscar la jugada candidata que no es la primera que ves', 'Copiar al rival', 'Sacrificar siempre'], r: 1 },
  ],
};

// ─────────────────────────────────────────────────────────────
// NOTACIÓN: español (oficial FIDE en lengua local) ↔ internacional
// ─────────────────────────────────────────────────────────────
export const PIEZAS_ES = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C', P: '' };

export function sanAEspanol(san) {
  return san.replace(/^([KQRBN])/, (_, l) => PIEZAS_ES[l])
            .replace(/=([KQRBN])/, (_, l) => '=' + PIEZAS_ES[l]);
}
