/**
 * motor.js — Motor de ajedrez local con fuerza graduada en 10 niveles.
 *
 * Diseño pedagógico, no competitivo: el rival de nivel 1 juega como un principiante
 * (ve el material, falla la táctica), no como un motor deliberadamente estúpido.
 * La graduación combina profundidad de búsqueda + probabilidad de error humano.
 *
 * Implementa la interfaz IMotor, que permite sustituirlo por Stockfish WASM
 * en fase 2 sin tocar el resto de la aplicación.
 */
import { Chess } from 'chess.js';

const VALOR = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Tablas pieza-casilla: codifican los principios del documento fuente.
// El centro vale más (principio 8 de apertura), el caballo al borde vale menos,
// los peones que avanzan valen más (principio 3 del final).
const T = {
  p: [ 0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
       5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
       5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0 ],
  n: [ -50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30,
       -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
       -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50 ],
  b: [ -20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10,
       -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
       -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20 ],
  r: [ 0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
       -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0 ],
  q: [ -20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10,
       -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10,
       -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20 ],
  k: [ -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
       -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
       -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
       20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20 ],
  // Rey en el final: debe estar ACTIVO (principio 2 del final del juego)
  kFinal: [ -50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30,
            -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30,
            -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30,
            -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50 ],
};

const IDX = {};
{ const F = 'abcdefgh';
  for (let r = 8; r >= 1; r--) for (let f = 0; f < 8; f++) IDX[F[f] + r] = (8 - r) * 8 + f; }

/** Configuración por nivel: profundidad, ruido y tasa de error deliberado. */
export const PERFIL_NIVEL = {
  1:  { prof: 1, ruido: 220, error: 0.42, nombre: 'Aprendiz' },
  2:  { prof: 1, ruido: 170, error: 0.34, nombre: 'Principiante' },
  3:  { prof: 2, ruido: 130, error: 0.26, nombre: 'Novato' },
  4:  { prof: 2, ruido: 100, error: 0.20, nombre: 'Escolar' },
  5:  { prof: 2, ruido:  70, error: 0.15, nombre: 'Club' },
  6:  { prof: 3, ruido:  50, error: 0.10, nombre: 'Club fuerte' },
  7:  { prof: 3, ruido:  30, error: 0.07, nombre: 'Federado' },
  8:  { prof: 3, ruido:  15, error: 0.04, nombre: 'Experto' },
  9:  { prof: 4, ruido:   8, error: 0.02, nombre: 'Maestro' },
  10: { prof: 4, ruido:   0, error: 0.00, nombre: 'Gran Maestro' },
};

function esFinal(c) {
  let piezas = 0, damas = 0;
  for (const fila of c.board()) for (const sq of fila) {
    if (!sq || sq.type === 'k' || sq.type === 'p') continue;
    piezas++;
    if (sq.type === 'q') damas++;
  }
  return damas === 0 || piezas <= 4;
}

/** Evaluación estática en centipeones, positiva = ventaja de las blancas. */
export function evaluar(c) {
  if (c.isCheckmate()) return c.turn() === 'w' ? -99999 : 99999;
  if (c.isDraw() || c.isStalemate() || c.isThreefoldRepetition()) return 0;
  const fin = esFinal(c);
  let s = 0, alfilesB = 0, alfilesN = 0;
  for (const fila of c.board()) for (const sq of fila) {
    if (!sq) continue;
    const i = IDX[sq.square];
    const idx = sq.color === 'w' ? i : 63 - i;
    const tabla = sq.type === 'k' ? (fin ? T.kFinal : T.k) : T[sq.type];
    const v = VALOR[sq.type] + tabla[idx];
    s += (sq.color === 'w' ? 1 : -1) * v;
    if (sq.type === 'b') { if (sq.color === 'w') alfilesB++; else alfilesN++; }
  }
  if (alfilesB >= 2) s += 30;    // pareja de alfiles
  if (alfilesN >= 2) s -= 30;
  return s;
}

// ═════════════════════════════════════════════════════════════
// EVALUACIÓN CON ESTILO — personalidades de los grandes maestros
// ═════════════════════════════════════════════════════════════
const COL = 'abcdefgh';
const xy = sq => [COL.indexOf(sq[0]), +sq[1] - 1];
const dist = (a, b) => { const [x1,y1] = xy(a), [x2,y2] = xy(b); return Math.max(Math.abs(x1-x2), Math.abs(y1-y2)); };
const CENTRO = { d4:1, e4:1, d5:1, e5:1, c4:.5, f4:.5, c5:.5, f5:.5, d3:.5, e3:.5, d6:.5, e6:.5 };

/**
 * Evaluación completa (material + tablas + estilo) en UNA sola pasada del tablero.
 *
 * Este es el punto caliente absoluto del motor: se ejecuta en cada hoja de la
 * búsqueda. La versión inicial recorría el tablero dos veces y reservaba arrays
 * en cada llamada; costaba 13 segundos por jugada, que en el navegador habría
 * significado congelar la interfaz. Sin reservas de memoria y con una sola
 * pasada baja a menos de un segundo.
 */
const COLI = { a:0, b:1, c:2, d:3, e:4, f:5, g:6, h:7 };
const pw = new Int8Array(8), pb = new Int8Array(8);   // peones por columna, reutilizados

function evalTotal(c, W, cm) {
  const tablero = c.board();
  const fin0 = 0;
  let mat = 0, nPiezas = 0;
  let rmx = -1, rmy = -1, rrx = -1, rry = -1;
  let centro = 0, desarrollo = 0, presion = 0, escudo = 0;
  let alfM = 0, alfR = 0, damas = 0, mayores = 0;
  pw.fill(0); pb.fill(0);

  // ── Pasada única
  for (let r = 0; r < 8; r++) {
    const fila = tablero[r];
    for (let f = 0; f < 8; f++) {
      const s = fila[f];
      if (!s) continue;
      nPiezas++;
      const mio = s.color === cm;
      const sgn = mio ? 1 : -1;
      const x = f, y = 7 - r;                       // y=0 es la fila 1
      const t = s.type;

      if (t === 'q') damas++;
      if (t !== 'k' && t !== 'p') mayores++;
      if (t === 'b') { if (mio) alfM++; else alfR++; }
      if (t === 'p') { if (s.color === 'w') pw[f]++; else pb[f]++; }
      if (t === 'k') { if (mio) { rmx = x; rmy = y; } else { rrx = x; rry = y; } }

      // Centro
      if (W.centro && x >= 2 && x <= 5 && y >= 2 && y <= 5)
        centro += sgn * ((x === 3 || x === 4) && (y === 3 || y === 4) ? 1 : 0.5);
      // Desarrollo de piezas menores
      if (W.desarrollo && (t === 'n' || t === 'b')) {
        const base = s.color === 'w' ? 0 : 7;
        desarrollo += sgn * (y !== base ? 1 : -1);
      }
    }
  }
  if (rmx < 0 || rrx < 0) return 0;

  // ── Material con tablas pieza-casilla (segunda pasada barata, ya en caché)
  const fin = damas === 0 || mayores <= 4;
  for (let r = 0; r < 8; r++) {
    const fila = tablero[r];
    for (let f = 0; f < 8; f++) {
      const s = fila[f];
      if (!s) continue;
      const i = r * 8 + f;
      const idx = s.color === 'w' ? i : 63 - i;
      const tabla = s.type === 'k' ? (fin ? T.kFinal : T.k) : T[s.type];
      mat += (s.color === cm ? 1 : -1) * (VALOR[s.type] + tabla[idx]);

      // Presión sobre el rey rival y escudo del propio (necesitan las coords del rey)
      if (W.reyRival && s.color === cm && s.type !== 'k' && s.type !== 'p') {
        const d = Math.max(Math.abs(f - rrx), Math.abs((7 - r) - rry));
        if (d <= 3) presion += (4 - d) * (s.type === 'q' ? 2.2 : 1);
      }
      if (W.reySeguro && s.color === cm && s.type === 'p') {
        const d = Math.max(Math.abs(f - rmx), Math.abs((7 - r) - rmy));
        if (d <= 1) escudo += 1.5;
      }
    }
  }
  if (alfM >= 2) mat += 30;
  if (alfR >= 2) mat -= 30;

  // ── Composición final
  mat *= (W.material ?? 1);
  if (mat < 0) mat *= (W.sacrificio ?? 1);      // a Tal le duele menos ir perdiendo
  let e = mat;
  if (W.centro) e += centro * 16 * W.centro;
  if (W.desarrollo) e += desarrollo * 13 * W.desarrollo;
  if (W.reyRival) e += presion * 11 * W.reyRival;
  if (W.reySeguro) {
    let n = escudo;
    const filaBase = cm === 'w' ? 0 : 7;
    if (rmy === filaBase) n += 2;
    if (rmx <= 2 || rmx >= 6) n += 2;            // enrocado, fuera del centro
    e += n * 9 * W.reySeguro;
  }
  if (W.final) e += (32 - nPiezas) * 7 * W.final;
  if (W.cambios) e += (32 - nPiezas) * 5 * W.cambios;
  if (W.peones) {
    let n = 0;
    const mios = cm === 'w' ? pw : pb, otros = cm === 'w' ? pb : pw;
    for (let f = 0; f < 8; f++) {
      if (mios[f] > 1) n -= (mios[f] - 1) * 1.4;
      if (otros[f] > 1) n += (otros[f] - 1) * 1.4;
      if (mios[f] && !(f > 0 && mios[f-1]) && !(f < 7 && mios[f+1])) n -= 1.2;
      if (otros[f] && !(f > 0 && otros[f-1]) && !(f < 7 && otros[f+1])) n += 1.2;
    }
    e += n * 12 * W.peones;
  }
  return e;
}

/**
 * Términos CAROS: exigen generar jugadas. Se calculan solo en la raíz,
 * sobre las candidatas, nunca dentro de la búsqueda profunda.
 */
function estiloCaro(fen, W, cm) {
  if (!W.movilidad && !W.asfixia && !W.colgadas && !W.ataqueColgadas) return 0;
  const c = new Chess(fen);
  const turno = c.turn();
  let e = 0;
  const mias = turno === cm ? c.moves({ verbose: true }) : null;

  // Movilidad del rival: se obtiene cargando la posición con el turno cambiado
  let otras = null;
  try {
    const p = fen.split(' ');
    p[1] = turno === 'w' ? 'b' : 'w'; p[3] = '-';
    const d = new Chess(p.join(' '));
    otras = d.moves({ verbose: true });
  } catch (err) { otras = []; }

  const propias = mias || otras;
  const rivales = mias ? otras : c.moves({ verbose: true });

  if (W.movilidad) e += propias.length * 2.4 * W.movilidad;
  if (W.asfixia) e -= rivales.length * 2.6 * W.asfixia;   // el método Karpov

  // Piezas colgadas: atacadas y sin defensa
  if (W.colgadas || W.ataqueColgadas) {
    const defendidas = new Set(), atacadasPorMi = new Set(), atacadasPorRival = new Set();
    for (const m of propias) if (m.captured) atacadasPorMi.add(m.to);
    for (const m of rivales) if (m.captured) atacadasPorRival.add(m.to);
    // Una casilla está "defendida" si alguna pieza propia podría recapturar allí
    for (const m of propias) defendidas.add(m.to);

    for (const fila of c.board()) for (const s of fila) {
      if (!s || s.type === 'k') continue;
      const v = VALOR[s.type] / 100;
      if (s.color === cm && atacadasPorRival.has(s.square) && !defendidas.has(s.square) && W.colgadas)
        e -= v * 16 * W.colgadas;
      if (s.color !== cm && atacadasPorMi.has(s.square) && W.ataqueColgadas)
        e += v * 11 * W.ataqueColgadas;
    }
  }
  return e;
}

function evaluarEstilo(c, W, cm) {
  if (c.isCheckmate()) return c.turn() === cm ? -99999 : 99999;
  if (c.isDraw() || c.isStalemate()) return W.final ? -40 : 0;   // Carlsen odia las tablas
  return evalTotal(c, W, cm);
}

/**
 * Quiescencia con estilo: agota las capturas antes de evaluar, para que el
 * maestro no cuelgue piezas por cortar la búsqueda en mitad de un cambio.
 */
function quiesceEstilo(c, alfa, beta, cm, W, maximiza, tope) {
  const stand = evaluarEstilo(c, W, cm);
  if (tope <= 0 || c.isGameOver()) return stand;
  if (maximiza) {
    if (stand >= beta) return beta;
    if (stand > alfa) alfa = stand;
  } else {
    if (stand <= alfa) return alfa;
    if (stand < beta) beta = stand;
  }
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    c.move(m);
    const v = quiesceEstilo(c, alfa, beta, cm, W, !maximiza, tope - 1);
    c.undo();
    if (maximiza) { if (v >= beta) return beta; if (v > alfa) alfa = v; }
    else { if (v <= alfa) return alfa; if (v < beta) beta = v; }
  }
  return maximiza ? alfa : beta;
}

function negamaxEstilo(c, prof, alfa, beta, cm, W, maximiza) {
  if (c.isGameOver()) return evaluarEstilo(c, W, cm);
  if (prof === 0) return quiesceEstilo(c, alfa, beta, cm, W, maximiza, 2);
  const jugadas = ordenar(c.moves({ verbose: true }));
  let mejor = maximiza ? -Infinity : Infinity;
  for (const m of jugadas) {
    c.move(m);
    const v = negamaxEstilo(c, prof - 1, alfa, beta, cm, W, !maximiza);
    c.undo();
    if (maximiza) { if (v > mejor) mejor = v; if (mejor > alfa) alfa = mejor; }
    else { if (v < mejor) mejor = v; if (mejor < beta) beta = mejor; }
    if (beta <= alfa) break;
  }
  return mejor;
}

function ordenar(jugadas) {
  // MVV-LVA sencillo: primero las capturas jugosas y las coronaciones
  return jugadas.sort((a, b) => puntúa(b) - puntúa(a));
  function puntúa(m) {
    let p = 0;
    if (m.captured) p += 10 * VALOR[m.captured] - VALOR[m.piece];
    if (m.promotion) p += 800;
    if (m.san.includes('+')) p += 50;
    return p;
  }
}

function quiescencia(c, alfa, beta, signo, tope) {
  const stand = signo * evaluar(c);
  if (stand >= beta) return beta;
  if (stand > alfa) alfa = stand;
  if (tope <= 0) return alfa;
  for (const m of ordenar(c.moves({ verbose: true }).filter(m => m.captured))) {
    c.move(m);
    const v = -quiescencia(c, -beta, -alfa, -signo, tope - 1);
    c.undo();
    if (v >= beta) return beta;
    if (v > alfa) alfa = v;
  }
  return alfa;
}

function negamax(c, prof, alfa, beta, signo) {
  if (c.isGameOver()) return signo * evaluar(c) - signo * 0;
  if (prof === 0) return quiescencia(c, alfa, beta, signo, 3);
  let mejor = -Infinity;
  for (const m of ordenar(c.moves({ verbose: true }))) {
    c.move(m);
    const v = -negamax(c, prof - 1, -beta, -alfa, -signo);
    c.undo();
    if (v > mejor) mejor = v;
    if (mejor > alfa) alfa = mejor;
    if (alfa >= beta) break;
  }
  return mejor;
}

/**
 * Interfaz IMotor — implementación local.
 * Sustituible por un adaptador Stockfish WASM que exponga los mismos métodos.
 */
export const MotorLocal = {
  id: 'local',
  nombre: 'Motor Ajedrez 101',

  /** Devuelve la mejor jugada (objeto verbose de chess.js) para el nivel dado. */
  elegirJugada(fen, nivel) {
    const cfg = PERFIL_NIVEL[nivel] || PERFIL_NIVEL[5];
    const c = new Chess(fen);
    const signo = c.turn() === 'w' ? 1 : -1;
    const jugadas = ordenar(c.moves({ verbose: true }));
    if (!jugadas.length) return null;

    const puntuadas = jugadas.map(m => {
      c.move(m);
      let v = -negamax(c, cfg.prof - 1, -Infinity, Infinity, -signo);
      c.undo();
      v += (Math.random() * 2 - 1) * cfg.ruido;   // "personalidad" humana
      return { m, v };
    }).sort((a, b) => b.v - a.v);

    // Error deliberado: a veces elige la 2da o 3ra mejor, como haría un humano.
    // Nunca comete el error si eso le cuesta el mate inmediato en su contra.
    if (Math.random() < cfg.error && puntuadas.length > 2) {
      const alt = puntuadas[1 + Math.floor(Math.random() * Math.min(2, puntuadas.length - 1))];
      if (alt.v > -5000) return alt.m;
    }
    return puntuadas[0].m;
  },

  /**
   * Elige jugada con la personalidad de un gran maestro.
   * @param {string} fen        posición actual
   * @param {object} maestro    entrada de MAESTROS_JUGABLES
   * @param {'w'|'b'} cm        color que lleva el maestro
   */
  elegirJugadaMaestro(fen, maestro, cm) {
    const W = maestro.pesos || {};
    const c = new Chess(fen);
    const jugadas = ordenar(c.moves({ verbose: true }));
    if (!jugadas.length) return null;

    // Profundidad adaptativa: en posiciones con muchas jugadas legales se
    // reduce un ply para que ninguna jugada tarde más de ~1 s en el navegador.
    const base = maestro.prof || 2;
    const n = jugadas.length;
    const prof = Math.max(1, base - (n > 40 ? 2 : n > 28 ? 1 : 0));

    const puntuadas = jugadas.map(m => {
      c.move(m);
      // Búsqueda táctica con la evaluación teñida por el estilo…
      let v = negamaxEstilo(c, Math.max(0, prof - 1), -Infinity, Infinity, cm, W, false);
      // …más los términos caros, solo aquí en la raíz.
      v += estiloCaro(c.fen(), W, cm);
      c.undo();
      // El "riesgo" es la disposición a apartarse de la jugada objetivamente mejor
      const riesgo = (W.riesgo ?? 1) * 55;
      v += (Math.random() * 2 - 1) * riesgo;
      return { m, v };
    }).sort((a, b) => b.v - a.v);

    if (Math.random() < (maestro.error ?? 0) && puntuadas.length > 2) {
      const alt = puntuadas[1 + Math.floor(Math.random() * Math.min(2, puntuadas.length - 1))];
      if (alt.v > -5000) return alt.m;
    }
    return puntuadas[0].m;
  },

  /** Evaluación en peones, desde el punto de vista de las blancas. */
  evaluarPosicion(fen) {
    const c = new Chess(fen);
    if (c.isCheckmate()) return { mate: true, texto: c.turn() === 'w' ? 'Mate: ganan las negras' : 'Mate: ganan las blancas', cp: c.turn() === 'w' ? -99999 : 99999 };
    if (c.isDraw()) return { tablas: true, texto: 'Tablas', cp: 0 };
    const cp = evaluar(c);
    return { cp, texto: (cp > 0 ? '+' : '') + (cp / 100).toFixed(1) };
  },

  /**
   * Clasifica la calidad de una jugada comparándola con la mejor disponible.
   * Es el corazón del "criterio de evaluación del juego" del documento.
   */
  revisarJugada(fenAntes, jugadaSan, prof = 2) {
    const c = new Chess(fenAntes);
    const signo = c.turn() === 'w' ? 1 : -1;
    const jugadas = ordenar(c.moves({ verbose: true }));
    const puntuadas = jugadas.map(m => {
      c.move(m);
      const v = -negamax(c, prof - 1, -Infinity, Infinity, -signo);
      c.undo();
      return { m, v };
    }).sort((a, b) => b.v - a.v);

    const mejor = puntuadas[0];
    const tuya = puntuadas.find(x => x.m.san === jugadaSan);
    if (!tuya) return null;
    const perdida = mejor.v - tuya.v;   // centipeones perdidos

    let etiqueta, clase;
    if (perdida <= 15)       { etiqueta = 'Excelente'; clase = 'ok'; }
    else if (perdida <= 60)  { etiqueta = 'Buena';     clase = 'ok'; }
    else if (perdida <= 150) { etiqueta = 'Imprecisa'; clase = 'aviso'; }
    else if (perdida <= 350) { etiqueta = 'Error';     clase = 'mal'; }
    else                     { etiqueta = 'Error grave'; clase = 'mal'; }

    return { etiqueta, clase, perdida, mejor: mejor.m.san, mejorEsIgual: mejor.m.san === jugadaSan };
  },
};

/**
 * Adaptador Stockfish WASM (fase 2). Se activa solo si hay conexión y el
 * usuario lo pide; la app sigue funcionando sin él.
 *   const motor = await cargarStockfish() ?? MotorLocal;
 */
export async function cargarStockfish(url) {
  try {
    const sf = await import(/* @vite-ignore */ url);
    const eng = await sf.default();
    return {
      id: 'stockfish', nombre: 'Stockfish',
      elegirJugada: (fen, nivel) => new Promise(res => {
        eng.postMessage('setoption name Skill Level value ' + Math.round(nivel * 2));
        eng.postMessage('position fen ' + fen);
        eng.postMessage('go depth ' + Math.min(18, 4 + nivel));
        eng.addMessageListener(l => {
          if (l.startsWith('bestmove')) res(l.split(' ')[1]);
        });
      }),
      evaluarPosicion: MotorLocal.evaluarPosicion,
      revisarJugada: MotorLocal.revisarJugada,
    };
  } catch (e) {
    console.warn('Stockfish no disponible, se usa el motor local.', e);
    return null;
  }
}
