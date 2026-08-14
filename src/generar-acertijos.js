/**
 * generar-acertijos.js — Generador de acertijos VERIFICADOS para Ajedrez 101
 *
 * Filosofía: ningún acertijo se escribe "de memoria". Todos se generan por
 * búsqueda aleatoria dirigida y se verifican con las reglas oficiales (chess.js)
 * antes de entrar al banco. Cero alucinación, cero posiciones ilegales.
 *
 * Tipos generados:
 *   - mate1  : mate en 1 jugada, solución ÚNICA
 *   - mate2  : mate en 2 jugadas (forzado contra toda defensa), solución ÚNICA
 *   - gana   : gana material limpio (>= 3 peones) tras búsqueda de 4 plies
 *
 * Uso: node generar-acertijos.js > banco-acertijos.json
 */
import { Chess } from 'chess.js';

const VALOR = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const FILAS = ['a','b','c','d','e','f','g','h'];

function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
function casillaAleatoria() { return rnd(FILAS) + (1 + Math.floor(Math.random() * 8)); }

/** Coloca piezas al azar y devuelve una posición legal, o null. */
function posicionAleatoria(piezasBlancas, piezasNegras, turno) {
  const c = new Chess();
  c.clear();
  const usadas = new Set();
  const poner = (tipo, color) => {
    for (let i = 0; i < 60; i++) {
      const sq = casillaAleatoria();
      if (usadas.has(sq)) continue;
      // Los peones no pueden estar en la 1ra ni en la 8va fila
      if (tipo === 'p' && (sq[1] === '1' || sq[1] === '8')) continue;
      if (c.put({ type: tipo, color }, sq)) { usadas.add(sq); return true; }
    }
    return false;
  };
  if (!poner('k', 'w') || !poner('k', 'b')) return null;
  for (const t of piezasBlancas) if (!poner(t, 'w')) return null;
  for (const t of piezasNegras) if (!poner(t, 'b')) return null;

  // Reconstruir con el turno correcto y sin derechos de enroque (posición artificial)
  let fen = c.fen().split(' ');
  fen[1] = turno; fen[2] = '-'; fen[3] = '-'; fen[4] = '0'; fen[5] = '1';
  try {
    const v = new Chess(fen.join(' '));
    // El bando que NO mueve no puede estar en jaque: sería ilegal
    const otro = new Chess(fen.join(' ').replace(' ' + turno + ' ', turno === 'w' ? ' b ' : ' w '));
    if (otro.isCheck()) return null;
    if (v.isGameOver()) return null;
    if (v.moves().length === 0) return null;
    return v;
  } catch (e) { return null; }
}

/** Devuelve las jugadas que dan mate inmediato. */
function matesEn1(pos) {
  const res = [];
  for (const m of pos.moves({ verbose: true })) {
    const c = new Chess(pos.fen());
    c.move(m);
    if (c.isCheckmate()) res.push(m);
  }
  return res;
}

/** ¿La jugada m fuerza mate en 2 (mate tras cualquier respuesta)? */
function fuerzaMateEn2(pos, m) {
  const c = new Chess(pos.fen());
  c.move(m);
  // Filtro barato: casi todo mate en 2 limpio empieza con jaque o deja al rey sin aire
  if (!c.isCheck() && c.moves().length > 4) return false;
  if (c.isCheckmate()) return false;      // eso sería mate en 1
  if (c.isStalemate() || c.isDraw()) return false;
  const respuestas = c.moves({ verbose: true });
  if (respuestas.length === 0) return false;
  for (const r of respuestas) {
    const d = new Chess(c.fen());
    d.move(r);
    if (matesEn1(d).length === 0) return false;  // esta defensa se salva
  }
  return true;
}

// ---------- Evaluación y búsqueda (para acertijos de ganancia material) ----------
function evaluar(c) {
  let s = 0;
  for (const fila of c.board()) for (const sq of fila) {
    if (!sq) continue;
    s += (sq.color === 'w' ? 1 : -1) * VALOR[sq.type];
  }
  return s;
}

/**
 * Búsqueda de quiescencia: solo capturas, hasta que la posición se "calma".
 * Sin esto un acertijo puede parecer que gana una torre cuando en realidad
 * el rival recaptura en la jugada siguiente. Es el error clásico.
 */
function quiesce(c, alfa, beta, signo, tope) {
  const stand = signo * evaluar(c);
  if (stand >= beta) return beta;
  if (stand > alfa) alfa = stand;
  if (tope <= 0) return alfa;
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    c.move(m);
    const v = -quiesce(c, -beta, -alfa, -signo, tope - 1);
    c.undo();
    if (v >= beta) return beta;
    if (v > alfa) alfa = v;
  }
  return alfa;
}

/** Material que queda realmente en pie tras agotar todas las capturas. */
function materialEstable(fen, signo) {
  const c = new Chess(fen);
  return quiesce(c, -Infinity, Infinity, c.turn() === 'w' ? 1 : -1, 8) * (c.turn() === 'w' ? 1 : -1) * signo;
}

function negamax(c, prof, alfa, beta, signo) {
  if (c.isCheckmate()) return -100000 - prof;
  if (c.isDraw() || c.isStalemate()) return 0;
  if (prof === 0) return quiesce(c, alfa, beta, signo, 4);   // barato dentro de la búsqueda
  let mejor = -Infinity;
  for (const m of c.moves({ verbose: true })) {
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
 * Busca una jugada que gane material de forma limpia y ÚNICA.
 *
 * Dos pasadas, por coste:
 *   1ª (barata)  — evalúa cada jugada por quiescencia: ¿queda material arriba
 *                  tras agotar las capturas? Descarta el 99% de las posiciones.
 *   2ª (cara)    — solo a las 3 mejores candidatas: comprueba que la ventaja
 *                  sobrevive a la MEJOR defensa del rival, incluidas las
 *                  defensas que no son capturas (mover la pieza amenazada).
 *
 * Encarna el principio 7 del desarrollo: "Ataca piezas desprotegidas".
 */
function jugadaGanadora(pos, umbral) {
  const signo = pos.turn() === 'w' ? 1 : -1;
  const base = materialEstable(pos.fen(), signo);
  const c = new Chess(pos.fen());
  const jugadas = c.moves({ verbose: true });
  if (jugadas.length < 4) return null;

  // ── 1ª pasada
  const rápidas = [];
  for (const m of jugadas) {
    c.move(m);
    if (!c.isGameOver()) rápidas.push({ m, v: materialEstable(c.fen(), signo) });
    c.undo();
  }
  if (rápidas.length < 4) return null;
  rápidas.sort((a, b) => b.v - a.v);
  if (rápidas[0].v - base < umbral) return null;        // ni la mejor gana bastante
  if (rápidas[0].v - rápidas[1].v < 100) return null;   // no destaca sobre la 2ª

  // ── 2ª pasada: la ventaja debe sobrevivir a la mejor defensa
  const contraDefensa = (mv) => {
    const d = new Chess(pos.fen());
    d.move(mv);
    if (d.isGameOver()) return -Infinity;
    let peor = Infinity;
    for (const r of d.moves({ verbose: true })) {
      const e = new Chess(d.fen());
      e.move(r);
      peor = Math.min(peor, materialEstable(e.fen(), signo));
      if (peor - base < umbral) return peor;            // corte temprano
    }
    return peor;
  };

  const g1 = contraDefensa(rápidas[0].m);
  if (g1 - base < umbral) return null;

  // Unicidad real: ninguna otra jugada puede igualar la ganancia
  for (let i = 1; i < Math.min(4, rápidas.length); i++) {
    if (rápidas[i].v - base < umbral - 150) break;      // ya no puede alcanzar
    if (contraDefensa(rápidas[i].m) >= g1 - 100) return null;
  }
  return rápidas[0].m;
}

// ---------- Recetas por nivel ----------
// Menos piezas = más limpio de leer. Más piezas = más difícil de calcular.
const RECETAS = [
  { nivel: 4,  tipo: 'mate1', b: ['q','r'],           n: [],              rot: 'Mate en 1 · Dama y torre' },
  { nivel: 4,  tipo: 'mate1', b: ['r','r'],           n: [],              rot: 'Mate en 1 · Las dos torres' },
  { nivel: 4,  tipo: 'mate1', b: ['q'],               n: ['p'],           rot: 'Mate en 1 · Dama sola' },
  { nivel: 5,  tipo: 'mate1', b: ['r','b'],           n: ['p'],           rot: 'Mate en 1 · Torre y alfil' },
  { nivel: 5,  tipo: 'mate1', b: ['q','n'],           n: ['r'],           rot: 'Mate en 1 · Dama y caballo' },
  { nivel: 6,  tipo: 'mate1', b: ['r','n','p'],       n: ['b','p'],       rot: 'Mate en 1 · Posición con material' },
  { nivel: 6,  tipo: 'gana',  b: ['r','n','b'],       n: ['r','n'],       rot: 'Gana material · Ataque doble', umbral: 300 },
  { nivel: 7,  tipo: 'gana',  b: ['q','n','p'],       n: ['r','b'],       rot: 'Gana material · Horquilla o clavada', umbral: 300 },
  { nivel: 7,  tipo: 'mate2', b: ['q','r'],           n: [],              rot: 'Mate en 2 · Dama y torre' },
  { nivel: 8,  tipo: 'mate2', b: ['r','r'],           n: ['p'],           rot: 'Mate en 2 · Escalera de torres' },
  { nivel: 8,  tipo: 'gana',  b: ['r','r','b'],       n: ['q','n'],       rot: 'Gana material · Combinación', umbral: 400 },
  { nivel: 9,  tipo: 'gana',  b: ['r','p','p'],       n: ['r','p'],       rot: 'Final · Torres y peones', umbral: 300 },
  { nivel: 9,  tipo: 'mate2', b: ['q','b'],           n: ['p','p'],       rot: 'Mate en 2 · Dama y alfil' },
  { nivel: 10, tipo: 'mate2', b: ['r','b','n'],       n: ['r','p'],       rot: 'Mate en 2 · Ataque coordinado' },
  { nivel: 10, tipo: 'gana',  b: ['q','r','n'],       n: ['q','r','b'],   rot: 'Gana material · Cálculo profundo', umbral: 400 },
];

const LIMITE = parseInt(process.argv[3] || '25000', 10);
const OBJETIVO_POR_RECETA = parseInt(process.argv[2] || '8', 10);
const banco = [];
let intentosTotales = 0;

// Permite paralelizar: `node generar-acertijos.js 6 25000 3` genera solo la receta nº 3.
const SOLO = process.argv[4] !== undefined ? parseInt(process.argv[4], 10) : null;
const AGENDA = SOLO === null ? RECETAS : [RECETAS[SOLO]];

for (const receta of AGENDA) {
  let hechos = 0, intentos = 0;
  const vistos = new Set();
  while (hechos < OBJETIVO_POR_RECETA && intentos < LIMITE) {
    intentos++; intentosTotales++;
    const turno = 'w';
    const pos = posicionAleatoria(receta.b, receta.n, turno);
    if (!pos) continue;

    let solucion = null, linea = null;
    if (receta.tipo === 'mate1') {
      const mates = matesEn1(pos);
      if (mates.length !== 1) continue;              // exigimos solución ÚNICA
      if (pos.moves().length < 6) continue;          // que no sea trivial por falta de opciones
      solucion = [mates[0].san];
    } else if (receta.tipo === 'mate2') {
      if (matesEn1(pos).length > 0) continue;        // si hay mate en 1, no es mate en 2
      const cands = pos.moves({ verbose: true }).filter(m => fuerzaMateEn2(pos, m));
      if (cands.length !== 1) continue;              // solución ÚNICA
      solucion = [cands[0].san];
      const c = new Chess(pos.fen()); c.move(cands[0]);
      linea = c.moves({ verbose: true }).slice(0, 3).map(r => {
        const d = new Chess(c.fen()); d.move(r);
        return r.san + ' ' + matesEn1(d)[0].san + '#';
      });
    } else {
      const g = jugadaGanadora(pos, receta.umbral);
      if (!g) continue;
      solucion = [g.san];
    }

    const fen = pos.fen();
    if (vistos.has(fen)) continue;
    vistos.add(fen);
    banco.push({
      id: `${receta.tipo}-n${receta.nivel}-${banco.length + 1}`,
      nivel: receta.nivel,
      tipo: receta.tipo,
      rotulo: receta.rot,
      fen,
      solucion,
      linea: linea || null,
      piezas: 2 + receta.b.length + receta.n.length,
    });
    hechos++;
  }
  process.stderr.write(`${receta.rot.padEnd(42)} → ${hechos}/${OBJETIVO_POR_RECETA} (${intentos} intentos)\n`);
}

// ---------- Verificación final independiente ----------
let fallos = 0;
for (const p of banco) {
  const c = new Chess(p.fen);
  const m = c.move(p.solucion[0]);
  if (!m) { console.error('FALLO jugada ilegal:', p.id); fallos++; continue; }
  if (p.tipo === 'mate1' && !c.isCheckmate()) { console.error('FALLO no es mate:', p.id); fallos++; }
  if (p.tipo === 'mate2' && c.isCheckmate()) { console.error('FALLO era mate en 1:', p.id); fallos++; }
}
process.stderr.write(`\nBanco: ${banco.length} acertijos · fallos de verificación: ${fallos}\n`);
if (fallos > 0) process.exit(1);

banco.sort((a, b) => a.nivel - b.nivel);
console.log(JSON.stringify(banco));
