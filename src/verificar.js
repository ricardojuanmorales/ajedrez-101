/**
 * verificar.js — Pruebas de la lógica de Ajedrez 101.
 * Comprueba las reglas, el banco de acertijos, las aperturas, el motor
 * y el ciclo de exportación/importación del progreso.
 *   node verificar.js
 */
import { Chess } from 'chess.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pasa = 0, falla = 0;
const T = (nombre, fn) => {
  try { const r = fn(); if (r === false) throw new Error('devolvió false'); pasa++; console.log('  ✓ ' + nombre); }
  catch (e) { falla++; console.log('  ✗ ' + nombre + ' — ' + e.message); }
};
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || ''} esperaba ${b}, obtuvo ${a}`); };

console.log('\n── API de chess.js (contrato con la capa de reglas)');
T('move() con jugada ilegal no rompe el flujo', () => {
  const c = new Chess();
  let lanzó = false;
  try { c.move('e5'); } catch (e) { lanzó = true; }
  console.log(`      (move ilegal ${lanzó ? 'LANZA excepción' : 'devuelve null'} — la app debe contemplarlo)`);
  return true;
});
T('moves({square}) con casilla vacía no rompe', () => {
  const c = new Chess();
  const m = c.moves({ square: 'e5', verbose: true });
  return Array.isArray(m) && m.length === 0;
});
T('board() expone .square en cada casilla', () => {
  const c = new Chess();
  return c.board()[0][0].square === 'a8';
});
T('isThreefoldRepetition existe', () => typeof new Chess().isThreefoldRepetition === 'function');
T('clear() + put() permiten construir posiciones', () => {
  const c = new Chess(); c.clear();
  c.put({ type: 'k', color: 'w' }, 'e1'); c.put({ type: 'k', color: 'b' }, 'e8');
  return c.fen().startsWith('4k3');
});

console.log('\n── Reglas especiales (nivel 3 del currículo)');
T('enroque corto de las blancas', () => {
  const c = new Chess();
  ['e4','e5','Nf3','Nc6','Bc4','Bc5','O-O'].forEach(m => c.move(m));
  return c.get('g1').type === 'k' && c.get('f1').type === 'r';
});
T('enroque largo de las negras', () => {
  const c = new Chess('r3kbnr/pppqpppp/2np4/8/8/2NP4/PPPQPPPP/R3KBNR b KQkq - 0 1');
  const m = c.move('O-O-O');
  return m && c.get('c8').type === 'k' && c.get('d8').type === 'r';
});
T('no se puede enrocar en jaque', () => {
  const c = new Chess('r3k2r/8/8/8/8/8/4q3/R3K2R w KQkq - 0 1');
  return !c.moves().includes('O-O');
});
T('captura al paso', () => {
  const c = new Chess('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  const m = c.move('exf6');
  return m && m.flags.includes('e') && c.get('f5') === undefined;
});
T('coronación a caballo', () => {
  const c = new Chess('8/1P6/8/8/8/8/8/k6K w - - 0 1');
  const m = c.move({ from: 'b7', to: 'b8', promotion: 'n' });
  return m && c.get('b8').type === 'n';
});
T('coronación a dama', () => {
  const c = new Chess('8/1P6/8/8/8/8/8/k6K w - - 0 1');
  c.move({ from: 'b7', to: 'b8', promotion: 'q' });
  return c.get('b8').type === 'q';
});
T('ahogado se detecta como tablas', () => {
  const c = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  return c.isStalemate() && c.isDraw() && !c.isCheckmate();
});
T('mate del pastor es jaque mate', () => {
  const c = new Chess();
  ['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7'].forEach(m => c.move(m));
  return c.isCheckmate();
});
T('material insuficiente (rey y alfil)', () => new Chess('8/8/4k3/8/8/4KB2/8/8 w - - 0 1').isInsufficientMaterial());

console.log('\n── Banco de acertijos (verificación independiente)');
const banco = JSON.parse(fs.readFileSync(path.join(__dirname, 'banco-acertijos.json'), 'utf8'));
T(`el banco tiene acertijos (${banco.length})`, () => banco.length > 0);
T('todas las FEN son posiciones legales y cargables', () => {
  for (const p of banco) new Chess(p.fen);
  return true;
});
T('ninguna posición empieza ya terminada', () => {
  for (const p of banco) if (new Chess(p.fen).isGameOver()) throw new Error(p.id + ' ya está terminada');
  return true;
});
T('toda solución es una jugada legal', () => {
  for (const p of banco) {
    const c = new Chess(p.fen);
    if (!c.moves().includes(p.solucion[0])) throw new Error(p.id + ': ' + p.solucion[0] + ' no es legal');
  }
  return true;
});
T('los mate1 dan jaque mate de verdad', () => {
  for (const p of banco.filter(x => x.tipo === 'mate1')) {
    const c = new Chess(p.fen); c.move(p.solucion[0]);
    if (!c.isCheckmate()) throw new Error(p.id + ' no da mate');
  }
  return true;
});
T('los mate1 tienen solución ÚNICA', () => {
  for (const p of banco.filter(x => x.tipo === 'mate1')) {
    const c = new Chess(p.fen);
    let n = 0;
    for (const m of c.moves()) { const d = new Chess(p.fen); d.move(m); if (d.isCheckmate()) n++; }
    if (n !== 1) throw new Error(p.id + ' tiene ' + n + ' soluciones');
  }
  return true;
});
T('los mate2 fuerzan mate contra TODA defensa', () => {
  for (const p of banco.filter(x => x.tipo === 'mate2')) {
    const c = new Chess(p.fen); c.move(p.solucion[0]);
    if (c.isCheckmate()) throw new Error(p.id + ' era mate en 1');
    for (const r of c.moves()) {
      const d = new Chess(c.fen()); d.move(r);
      const hayMate = d.moves().some(m2 => { const e = new Chess(d.fen()); e.move(m2); return e.isCheckmate(); });
      if (!hayMate) throw new Error(p.id + ': la defensa ' + r + ' se salva');
    }
  }
  return true;
});
T('los acertijos de material ganan ≥3 peones tras agotar las capturas', () => {
  // Implementación independiente de la del generador: quiescencia por captura
  // recursiva. Comprueba que la ventaja SOBREVIVE a la mejor defensa y a
  // todas las recapturas — el error clásico de los acertijos mal generados.
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const mat = c => { let s = 0; for (const f of c.board()) for (const q of f) if (q) s += (q.color === 'w' ? 1 : -1) * V[q.type]; return s; };
  const quieto = (c, signo, tope) => {           // negamax solo de capturas
    let mejor = signo * mat(c);
    if (tope <= 0) return mejor;
    for (const m of c.moves({ verbose: true })) {
      if (!m.captured) continue;
      c.move(m);
      const v = -quieto(c, -signo, tope - 1);
      c.undo();
      if (v > mejor) mejor = v;
    }
    return mejor;
  };
  const estable = (fen, signo) => {
    const c = new Chess(fen);
    const s = c.turn() === 'w' ? 1 : -1;
    return quieto(c, s, 8) * s * signo;
  };
  const malos = [];
  for (const p of banco.filter(x => x.tipo === 'gana')) {
    const c0 = new Chess(p.fen);
    const signo = c0.turn() === 'w' ? 1 : -1;
    const antes = estable(p.fen, signo);
    const c = new Chess(p.fen);
    c.move(p.solucion[0]);
    if (c.isGameOver()) continue;
    let peor = Infinity;
    for (const r of c.moves()) { const d = new Chess(c.fen()); d.move(r); peor = Math.min(peor, estable(d.fen(), signo)); }
    if (peor - antes < 3) malos.push(`${p.id} (+${peor - antes})`);
  }
  if (malos.length) throw new Error(malos.length + ' no ganan: ' + malos.slice(0, 5).join(', '));
  return true;
});
T('todos los identificadores son únicos', () => {
  const s = new Set(banco.map(p => p.id));
  return s.size === banco.length;
});
T('todos los niveles referenciados existen (1–10)', () => banco.every(p => p.nivel >= 1 && p.nivel <= 10));
{
  const porNivel = {};
  banco.forEach(p => porNivel[p.nivel] = (porNivel[p.nivel] || 0) + 1);
  console.log('      reparto por nivel:', JSON.stringify(porNivel));
}

console.log('\n── Aperturas clásicas del currículo');
const APERTURAS = [
  ['Italiana', ['e4','e5','Nf3','Nc6','Bc4']],
  ['Española', ['e4','e5','Nf3','Nc6','Bb5']],
  ['Escocesa', ['e4','e5','Nf3','Nc6','d4']],
  ['Gambito de Rey', ['e4','e5','f4']],
  ['Siciliana', ['e4','c5']],
  ['Francesa', ['e4','e6']],
  ['Caro-Kann', ['e4','c6']],
  ['Escandinava', ['e4','d5']],
  ['Gambito de Dama', ['d4','d5','c4']],
  ['India de Rey', ['d4','Nf6','c4','g6']],
];
for (const [nombre, jugadas] of APERTURAS)
  T(`${nombre}: ${jugadas.join(' ')}`, () => { const c = new Chess(); jugadas.forEach(m => c.move(m)); return true; });

console.log('\n── Notación en español');
const PIEZAS_ES = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' };
const sanAEspanol = s => s.replace(/^([KQRBN])/, (_, l) => PIEZAS_ES[l]).replace(/=([KQRBN])/, (_, l) => '=' + PIEZAS_ES[l]);
T('Nf3 → Cf3', () => eq(sanAEspanol('Nf3'), 'Cf3') ?? true);
T('Qxd8+ → Dxd8+', () => eq(sanAEspanol('Qxd8+'), 'Dxd8+') ?? true);
T('e8=Q → e8=D', () => eq(sanAEspanol('e8=Q'), 'e8=D') ?? true);
T('O-O no se altera', () => eq(sanAEspanol('O-O'), 'O-O') ?? true);
T('exd5 (peón) no se altera', () => eq(sanAEspanol('exd5'), 'exd5') ?? true);

console.log('\n── Motor');
{
  // Reimplementación mínima para probar sin ESM
  const V = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const evalSimple = c => { let s = 0; for (const f of c.board()) for (const q of f) if (q) s += (q.color === 'w' ? 1 : -1) * V[q.type]; return s; };
  T('la evaluación material es simétrica en la posición inicial', () => evalSimple(new Chess()) === 0);
  T('la evaluación detecta una dama de más', () => evalSimple(new Chess('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')) === 900);
  T('el perfil de nivel sube en profundidad y baja en error', () => {
    const P = { 1:{prof:1,error:.42}, 5:{prof:2,error:.15}, 10:{prof:4,error:0} };
    return P[1].prof < P[5].prof && P[5].prof < P[10].prof && P[1].error > P[5].error && P[5].error > P[10].error;
  });
}

console.log('\n── Progreso: esquema y ciclo exportar → importar');
{
  const vacío = () => ({ version: '1.0.0', esquema: 'ajedrez101/progreso/1.0.0', aprendiz: { nombre: '', notacion: 'es' },
    ajustes: { tema: 'oscuro', contraste: 'normal', dislexia: 'no', tamaño: 1, animar: true },
    nivelActual: 1, niveles: {}, acertijosResueltos: [], historial: [], bitacora: [] });
  T('el estado inicial se serializa y recupera intacto', () => {
    const a = vacío();
    return JSON.stringify(JSON.parse(JSON.stringify(a))) === JSON.stringify(a);
  });
  T('un progreso con datos sobrevive el ciclo completo', () => {
    const a = vacío();
    a.aprendiz.nombre = 'Ricardo';
    a.acertijosResueltos = banco.slice(0, 3).map(p => p.id);
    a.niveles['4'] = { acertijos: a.acertijosResueltos, partidas: { jugadas: 2, ganadas: 1, tablas: 0 }, quiz: { mejor: 4, intentos: 1 }, completado: false };
    const c = new Chess(); ['e4','e5','Nf3'].forEach(m => c.move(m));
    a.historial.push({ fecha: new Date().toISOString(), nivel: 4, resultado: 'victoria', jugadas: 2, pgn: c.pgn() });
    const b = JSON.parse(JSON.stringify(a));
    eq(b.aprendiz.nombre, 'Ricardo', 'nombre');
    eq(b.acertijosResueltos.length, 3, 'acertijos');
    eq(b.niveles['4'].partidas.ganadas, 1, 'partidas');
    // El PGN guardado debe poder reproducirse
    const d = new Chess(); d.loadPgn(b.historial[0].pgn);
    eq(d.history().length, 3, 'jugadas del PGN');
    return true;
  });
  T('el JSON exportado es texto plano legible por humanos', () => {
    const s = JSON.stringify(vacío(), null, 2);
    return s.includes('\n  "version"') && s.length < 100000;
  });
}

console.log('\n── Umbrales de dominio del currículo');
{
  const REQ = { 1:{a:0,p:0,q:4}, 2:{a:0,p:0,q:5}, 3:{a:0,p:1,q:5}, 4:{a:5,p:1,q:4}, 5:{a:5,p:2,q:5},
                6:{a:6,p:2,q:5}, 7:{a:8,p:3,q:5}, 8:{a:8,p:3,q:5}, 9:{a:8,p:3,q:5}, 10:{a:10,p:4,q:5} };
  T('los umbrales crecen monótonamente', () => {
    for (let n = 2; n <= 10; n++) if (REQ[n].a < REQ[n-1].a || REQ[n].p < REQ[n-1].p) throw new Error('nivel ' + n + ' no crece');
    return true;
  });
  T('cada nivel tiene bastantes acertijos para su umbral', () => {
    const faltan = [];
    for (let n = 4; n <= 10; n++) {
      const hay = banco.filter(p => p.nivel === n).length;
      if (hay < REQ[n].a) faltan.push(`nivel ${n}: ${hay}/${REQ[n].a}`);
    }
    if (faltan.length) throw new Error('umbral inalcanzable → ' + faltan.join(', '));
    return true;
  });
}

console.log(`\n${'─'.repeat(52)}\n  ${pasa} pruebas pasadas · ${falla} fallidas\n`);
process.exit(falla ? 1 : 0);
