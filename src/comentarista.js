/**
 * comentarista.js — Comentarista experto local.
 *
 * No usa IA ni red: detecta patrones concretos en la posición y los explica
 * citando el principio del documento fuente que aplica. Esa restricción es
 * una ventaja pedagógica, no una limitación: el comentarista nunca inventa
 * nada y siempre remite a algo que el aprendiz ya ha estudiado.
 *
 * Regla de oro: solo afirma lo que puede demostrar sobre el tablero.
 */
import { Chess } from 'chess.js';

const VALOR = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NOMBRE = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const CENTRALES = ['d4', 'e4', 'd5', 'e5'];

const azar = a => a[Math.floor(Math.random() * a.length)];

/** Jugadas que un color podría hacer en esta posición, aunque no sea su turno. */
function jugadasDe(fen, color) {
  const c = new Chess(fen);
  if (c.turn() === color) { try { return c.moves({ verbose: true }); } catch (e) { return []; } }
  const p = fen.split(' ');
  p[1] = color; p[3] = '-';
  try { return new Chess(p.join(' ')).moves({ verbose: true }); } catch (e) { return []; }
}

/** Piezas de `color` que están atacadas y sin defensa. */
function colgadas(fen, color) {
  const rival = color === 'w' ? 'b' : 'w';
  const c = new Chess(fen);
  const atacadas = new Set(), defendidas = new Set();
  for (const m of jugadasDe(fen, rival)) if (m.captured) atacadas.add(m.to);
  for (const m of jugadasDe(fen, color)) defendidas.add(m.to);
  const res = [];
  for (const fila of c.board()) for (const s of fila) {
    if (!s || s.color !== color || s.type === 'k') continue;
    if (atacadas.has(s.square) && !defendidas.has(s.square)) res.push(s);
  }
  return res.sort((a, b) => VALOR[b.type] - VALOR[a.type]);
}

/** ¿La pieza que acaba de moverse ataca dos o más piezas valiosas a la vez? */
function horquilla(fenDespues, casilla, colorMovio) {
  const c = new Chess(fenDespues);
  const pieza = c.get(casilla);
  if (!pieza || pieza.type === 'q') return null;   // la dama ataca todo, no es noticia
  const blancos = [];
  for (const m of jugadasDe(fenDespues, colorMovio)) {
    if (m.from !== casilla || !m.captured) continue;
    if (VALOR[m.captured] >= 3 || m.captured === 'k') blancos.push(m);
  }
  // El jaque cuenta como uno de los dos objetivos
  const daJaque = c.isCheck();
  if (daJaque && blancos.length >= 1) return { pieza: pieza.type, objetivos: blancos, conJaque: true };
  if (blancos.length >= 2) return { pieza: pieza.type, objetivos: blancos, conJaque: false };
  return null;
}

function fase(c) {
  const n = c.history().length;
  let piezas = 0, damas = 0;
  for (const f of c.board()) for (const s of f) {
    if (!s || s.type === 'p' || s.type === 'k') continue;
    piezas++; if (s.type === 'q') damas++;
  }
  if (damas === 0 || piezas <= 4) return 'final';
  if (n < 20) return 'apertura';
  return 'medio';
}

/**
 * Analiza una jugada y devuelve entre 1 y 2 comentarios ordenados por relevancia.
 * @param {string} fenAntes   posición antes de la jugada
 * @param {object} jugada     objeto verbose de chess.js ya ejecutado
 * @param {Chess}  juego      partida en su estado actual (después de la jugada)
 * @param {object} opts       { revision, esDelAprendiz, notar }
 */
export function comentar(fenAntes, jugada, juego, opts = {}) {
  const { revision, esDelAprendiz = true, notar = s => s } = opts;
  const fenDespues = juego.fen();
  const color = jugada.color;
  const rival = color === 'w' ? 'b' : 'w';
  const f = fase(juego);
  const hist = juego.history({ verbose: true });
  const nJugadas = hist.length;
  const quien = esDelAprendiz ? 'tú' : 'rival';
  const dichos = [];

  const di = (prioridad, texto, principio, tono = 'neutro') =>
    dichos.push({ prioridad, texto, principio, tono });

  // ── 1. Finales de partida
  if (juego.isCheckmate()) {
    di(100, esDelAprendiz ? '¡Jaque mate! El rey no tiene ni escape, ni bloqueo, ni captura posible.'
      : 'Jaque mate. Repasa las tres salidas del jaque: mover el rey, capturar al atacante o interponer una pieza.',
      'Nivel 4 · Jaque mate', esDelAprendiz ? 'bien' : 'mal');
    return dichos;
  }
  if (juego.isStalemate()) {
    di(100, 'Tablas por ahogado: el rey no está en jaque pero no queda ninguna jugada legal. Cuidado con esto cuando vas ganando.', 'Nivel 3 · Reglas especiales', 'aviso');
    return dichos;
  }
  if (juego.isInsufficientMaterial()) {
    di(100, 'Tablas: no queda material suficiente para dar mate. Recuerda el principio 1 del final: hace falta una torre, o caballo y alfil.', 'Final · Principio 1', 'aviso');
    return dichos;
  }

  // ── 2. Calidad objetiva de la jugada (si el motor la evaluó)
  if (revision && esDelAprendiz) {
    if (revision.clase === 'mal')
      di(90, `${revision.etiqueta}: esa jugada cuesta ${(revision.perdida / 100).toFixed(1)} puntos. Se jugaba ${notar(revision.mejor)}.`, 'Nivel 10 · Evaluación', 'mal');
    else if (revision.clase === 'aviso')
      di(60, `Imprecisión pequeña. ${notar(revision.mejor)} era algo mejor.`, 'Nivel 10 · Evaluación', 'aviso');
    else if (revision.mejorEsIgual)
      di(45, azar(['Jugada exacta: es justo la mejor de la posición.', 'Perfecto, esa era la jugada principal.', 'La mejor. Bien vista.']), 'Nivel 10 · Evaluación', 'bien');
  }

  // ── 3. Patrones tácticos concretos
  const h = horquilla(fenDespues, jugada.to, color);
  if (h) {
    const obj = h.objetivos.map(m => `${NOMBRE[m.captured]} de ${m.to}`).join(' y ');
    di(85, h.conJaque
      ? `¡Horquilla con jaque! El ${NOMBRE[h.pieza]} de ${jugada.to} da jaque y a la vez ataca ${obj}. El rey tiene que salir y la pieza cae.`
      : `¡Horquilla! El ${NOMBRE[h.pieza]} de ${jugada.to} ataca ${obj} al mismo tiempo. Solo se puede salvar una.`,
      'Nivel 7 · Táctica', esDelAprendiz ? 'bien' : 'mal');
  }

  const misColgadas = colgadas(fenDespues, color);
  if (misColgadas.length && VALOR[misColgadas[0].type] >= 3) {
    const p = misColgadas[0];
    di(80, esDelAprendiz
      ? `Ojo: tu ${NOMBRE[p.type]} de ${p.square} queda atacado y sin defensa.`
      : `Su ${NOMBRE[p.type]} de ${p.square} está desprotegido. Mira si puedes atacarlo.`,
      'Desarrollo · Principio 3: evita piezas desprotegidas', esDelAprendiz ? 'mal' : 'bien');
  }
  const suyasColgadas = colgadas(fenDespues, rival);
  if (esDelAprendiz && suyasColgadas.length && VALOR[suyasColgadas[0].type] >= 3 && !h) {
    const p = suyasColgadas[0];
    di(70, `Su ${NOMBRE[p.type]} de ${p.square} está sin defensa. Ataca piezas desprotegidas.`,
      'Desarrollo · Principio 7: ataca piezas desprotegidas', 'bien');
  }

  if (juego.isCheck() && !h)
    di(55, esDelAprendiz ? 'Jaque. Recuerda: dar jaque solo es bueno si mejora tu posición, no por dar jaque.'
      : 'Estás en jaque. Tres salidas: mover el rey, capturar al atacante o interponer una pieza.',
      'Nivel 4 · Jaque', 'neutro');

  // ── 4. Principios de APERTURA
  if (f === 'apertura') {
    if (nJugadas <= 2 && jugada.piece === 'p' && CENTRALES.includes(jugada.to))
      di(50, 'Buen comienzo: abres con un peón central y reclamas el centro desde la primera jugada.', 'Apertura · Principio 1', 'bien');

    if (jugada.san === 'O-O' || jugada.san === 'O-O-O')
      di(65, jugada.san === 'O-O'
        ? 'Enroque corto. Rey a salvo y torre activada de una vez: exactamente lo que pide el principio 7.'
        : 'Enroque largo. Válido, pero el rey queda algo más expuesto; el principio 7 prefiere el lado del rey.',
        'Apertura · Principio 7', jugada.san === 'O-O' ? 'bien' : 'neutro');

    if (jugada.piece === 'q' && nJugadas <= 8)
      di(75, esDelAprendiz
        ? 'Cuidado: sacas la dama muy temprano. El rival va a ganar tiempo atacándola mientras desarrolla.'
        : 'Ha sacado la dama temprano. Gana tiempo atacándola con piezas menores mientras desarrollas.',
        'Apertura · Principio 6', esDelAprendiz ? 'aviso' : 'bien');

    // Mover dos veces la misma pieza en la apertura
    const previas = hist.filter((m, i) => i % 2 === (color === 'w' ? 0 : 1));
    const repetida = previas.filter(m => m.to === jugada.from && m.piece === jugada.piece).length;
    if (repetida > 0 && jugada.piece !== 'p' && !jugada.captured)
      di(58, 'Mueves la misma pieza dos veces en la apertura. Cada tiempo cuenta: es mejor sacar una pieza nueva.',
        'Apertura · Principio 4', 'aviso');

    // Cuántos peones ha movido
    const peones = previas.filter(m => m.piece === 'p').length;
    if (jugada.piece === 'p' && peones >= 4)
      di(52, `Llevas ${peones} jugadas de peón en la apertura. El principio 5 pide mover los menos peones posibles y sacar piezas.`,
        'Apertura · Principio 5', 'aviso');

    if (jugada.piece === 'n' && nJugadas <= 6)
      di(42, 'Caballo antes que alfil: el caballo tiene menos casillas buenas, así que se decide primero.',
        'Apertura · Principio 3', 'bien');

    if (jugada.captured && VALOR[jugada.captured] < VALOR[jugada.piece] && !revision)
      di(62, `Cambias ${NOMBRE[jugada.piece]} por ${NOMBRE[jugada.captured]}. Asegúrate de que hay una razón: el principio 10 dice que no se sacrifica sin motivo.`,
        'Apertura · Principio 10', 'aviso');

    // Rey que se pasea
    if (jugada.piece === 'k' && jugada.san !== 'O-O' && jugada.san !== 'O-O-O')
      di(68, 'Sacas el rey y pierdes el derecho a enrocar. En la apertura el rey se esconde, no se pasea.',
        'Desarrollo · Principio 4: no saques al rey', 'aviso');
  }

  // ── 5. Principios de DESARROLLO (medio juego)
  if (f === 'medio') {
    const c = new Chess(fenDespues);
    let mat = 0;
    for (const fl of c.board()) for (const s of fl) if (s) mat += (s.color === color ? 1 : -1) * VALOR[s.type];
    if (jugada.captured && mat > 0)
      di(48, 'Vas por delante en material y cambias piezas: eso simplifica hacia un final ganado.',
        'Desarrollo · Principio 2', 'bien');
    if (mat < -2 && !juego.isCheck())
      di(46, 'Estás en desventaja material. El principio 10 del desarrollo dice que la mejor defensa es el contraataque, si es posible.',
        'Desarrollo · Principio 10', 'neutro');

    const atacantes = jugadasDe(fenDespues, color).filter(m => m.captured && VALOR[m.captured] >= 3);
    if (atacantes.length >= 2)
      di(44, 'Tienes más de una pieza apuntando al campo rival. Toda combinación de ataque nace de atacar con varias piezas.',
        'Desarrollo · Principio 5', 'bien');
  }

  // ── 6. Principios del FINAL
  if (f === 'final') {
    if (jugada.piece === 'k')
      di(64, 'Bien: mueves el rey. En el final el rey debe estar activo — deja de esconderse y se convierte en una pieza de ataque más.',
        'Final · Principio 2: el rey debe estar activo', 'bien');
    if (jugada.promotion)
      di(88, `Coronas en ${NOMBRE[jugada.promotion]}. Los peones deben ser llevados hasta el final del tablero.`,
        'Final · Principio 3', 'bien');
    if (jugada.piece === 'p' && !jugada.captured)
      di(40, 'Avanzas un peón. En el final los peones son los que deciden: llévalos hasta el fondo.',
        'Final · Principio 3', 'neutro');
    if (jugada.piece === 'r')
      di(38, 'Recuerda: las torres van detrás de los peones pasados, sean tuyos o suyos.',
        'Final · Principio 9', 'neutro');
    if (jugada.captured === 'p')
      di(42, 'Con ventaja se cambian piezas, no peones. Sin peones no hay con qué coronar.',
        'Final · Principio 5', 'neutro');
  }

  // ── 7. Si no hubo nada llamativo, comenta la posición
  if (!dichos.length) {
    const c = new Chess(fenDespues);
    const mov = jugadasDe(fenDespues, color).length;
    di(10, azar([
      `Jugada tranquila. Tienes ${mov} jugadas legales: cuantas más casillas controles, mejor.`,
      'Posición estable. Aprovecha para pensar un plan corto y concreto.',
      'Nada forzado aquí. Mira qué pieza tuya está peor colocada y mejórala.',
    ]), f === 'final' ? 'Final · Principio 2' : 'Desarrollo · Principio 1', 'neutro');
  }

  return dichos.sort((a, b) => b.prioridad - a.prioridad).slice(0, 2);
}

/** Presentación de un maestro al empezar el reto. */
export function presentar(maestro) {
  return `${maestro.nombre} (${maestro.años}). «${maestro.lema}» — ${maestro.consejo}`;
}

/** Voz del navegador. Opcional y desactivable; nunca sale de tu equipo. */
export const Voz = {
  activa: false,
  hablar(texto) {
    if (!this.activa || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES'; u.rate = 1.02; u.pitch = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* sin voz disponible: se ignora */ }
  },
  callar() { try { speechSynthesis.cancel(); } catch (e) {} },
};
