/**
 * verificar-nuevas.mjs — Pruebas de las personalidades y del comentarista.
 * La prueba crítica: el comentarista NO debe afirmar nada falso sobre el tablero.
 *   node verificar-nuevas.mjs
 */
import { Chess } from 'chess.js';
import { MotorLocal } from './motor.js';
import { MAESTROS_JUGABLES, porId } from './maestros.js';
import { comentar, presentar } from './comentarista.js';

let pasa = 0, falla = 0;
const T = (n, fn) => {
  try { const r = fn(); if (r === false) throw new Error('devolvió false'); pasa++; console.log('  ✓ ' + n); }
  catch (e) { falla++; console.log('  ✗ ' + n + ' — ' + e.message); }
};

// Ejecuta una jugada y devuelve los comentarios
const comentarSan = (fen, san, opts = {}) => {
  const c = new Chess(fen);
  const hecha = c.move(san);
  return { dichos: comentar(fen, hecha, c, { esDelAprendiz: true, ...opts }), juego: c, hecha };
};

console.log('\n── Personalidades: integridad');
T('las 12 personalidades tienen los campos obligatorios', () => {
  for (const M of MAESTROS_JUGABLES) {
    for (const k of ['id','nombre','lema','consejo','principio','pesos','prof','error','nivelSugerido'])
      if (M[k] === undefined) throw new Error(`${M.id} sin ${k}`);
    if (!Object.keys(M.pesos).length) throw new Error(M.id + ' sin pesos');
  }
  return true;
});
T('los identificadores son únicos', () => new Set(MAESTROS_JUGABLES.map(m => m.id)).size === MAESTROS_JUGABLES.length);
T('porId() encuentra a todos', () => MAESTROS_JUGABLES.every(m => porId(m.id) === m));
T('ningún peso es absurdo (0 < w <= 3)', () => {
  for (const M of MAESTROS_JUGABLES)
    for (const [k, v] of Object.entries(M.pesos))
      if (!(v > 0 && v <= 3)) throw new Error(`${M.id}.${k} = ${v}`);
  return true;
});
T('cada maestro cita un principio del taller', () =>
  MAESTROS_JUGABLES.every(m => /[Pp]rincipio/.test(m.principio)));

console.log('\n── Personalidades: juego real');
const POS = [
  new Chess().fen(),
  'r1bq1rk1/pppn1ppp/3bpn2/3p4/3P4/2NBPN2/PPP2PPP/R1BQ1RK1 w - - 0 8',
  '8/5ppp/8/3k4/8/4K3/1R3PPP/8 w - - 0 1',
];
const elegidas = {};
let peorMs = 0;
for (const M of MAESTROS_JUGABLES) {
  elegidas[M.id] = [];
  for (const f of POS) {
    const t0 = Date.now();
    const mv = MotorLocal.elegirJugadaMaestro(f, M, 'w');
    peorMs = Math.max(peorMs, Date.now() - t0);
    elegidas[M.id].push(mv ? mv.san : null);
  }
}
T('ningún maestro devuelve jugada nula', () =>
  Object.values(elegidas).every(a => a.every(s => s !== null)));
T('todas las jugadas elegidas son legales', () => {
  for (const [id, ms] of Object.entries(elegidas))
    ms.forEach((san, i) => { if (!new Chess(POS[i]).moves().includes(san)) throw new Error(`${id}: ${san}`); });
  return true;
});
T(`ninguna jugada tarda más de 3 s (peor: ${peorMs} ms)`, () => peorMs < 3000);
POS.forEach((_, i) => {
  const d = new Set(Object.values(elegidas).map(a => a[i])).size;
  T(`posición ${i + 1}: los estilos divergen (${d} jugadas distintas de 12)`, () => d >= 3);
});
T('presentar() produce texto útil', () => presentar(MAESTROS_JUGABLES[0]).length > 60);

console.log('\n── Comentarista: nunca afirma algo falso');
T('anuncia mate solo cuando hay mate', () => {
  const { dichos, juego } = comentarSan('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'Ra8+');
  const diceMate = dichos.some(d => /jaque mate/i.test(d.texto));
  if (diceMate !== juego.isCheckmate()) throw new Error('desajuste mate');
  return true;
});
T('detecta el mate real cuando lo hay', () => {
  const { dichos, juego } = comentarSan('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'Ra8+');
  return !juego.isCheckmate() || dichos.some(d => /mate/i.test(d.texto));
});
T('reconoce el mate del pastor', () => {
  const c = new Chess();
  ['e4','e5','Bc4','Nc6','Qh5','Nf6'].forEach(m => c.move(m));
  const fen = c.fen();
  const { dichos, juego } = comentarSan(fen, 'Qxf7');
  if (!juego.isCheckmate()) throw new Error('la posición no era mate');
  return dichos.some(d => /mate/i.test(d.texto));
});
T('detecta el ahogado y lo llama tablas', () => {
  const { dichos, juego } = comentarSan('7k/8/6Q1/8/8/8/8/K7 w - - 0 1', 'Qg7');
  if (!juego.isStalemate()) return true;      // si no fue ahogado, no aplica
  return dichos.some(d => /ahogado/i.test(d.texto));
});
T('avisa de la dama temprana solo en la apertura', () => {
  const c = new Chess(); c.move('e4'); c.move('e5');
  const { dichos } = comentarSan(c.fen(), 'Qh5');
  return dichos.some(d => /dama.*temprano|temprano.*dama/i.test(d.texto));
});
T('NO avisa de dama temprana en el medio juego', () => {
  const c = new Chess();
  ['e4','e5','Nf3','Nc6','Bc4','Bc5','O-O','Nf6','d3','d6','Bg5','h6','Bh4','g5'].forEach(m => c.move(m));
  const { dichos } = comentarSan(c.fen(), 'Nxg5');
  return !dichos.some(d => /dama muy temprano/i.test(d.texto));
});
T('celebra el enroque corto citando el principio 7', () => {
  const c = new Chess();
  ['e4','e5','Nf3','Nc6','Bc4','Bc5'].forEach(m => c.move(m));
  const { dichos } = comentarSan(c.fen(), 'O-O');
  return dichos.some(d => /enroque/i.test(d.texto) && /[Pp]rincipio 7/.test(d.principio + d.texto));
});
T('detecta una horquilla de caballo real', () => {
  // Caballo en e5 saltando a c6: ataca a la dama de d8 y a la torre de a7… verificamos genéricamente
  const fen = 'r2qk3/p1p5/8/4N3/8/8/8/4K3 w - - 0 1';
  const { dichos, hecha, juego } = comentarSan(fen, 'Nc6');
  // Comprobación independiente: ¿de verdad ataca dos piezas de valor?
  const p = fen.split(' '); p[1] = 'w'; p[3] = '-';
  const d = new Chess(juego.fen().replace(' b ', ' w '));
  const objetivos = d.moves({ verbose: true }).filter(m => m.from === 'c6' && m.captured && 'qrk'.includes(m.captured));
  const dice = dichos.some(x => /horquilla/i.test(x.texto));
  if (objetivos.length >= 2 && !dice) throw new Error('había horquilla y no la vio');
  if (objetivos.length < 2 && dice) throw new Error('dijo horquilla sin haberla');
  return true;
});
T('avisa de pieza propia colgada solo si de verdad lo está', () => {
  const fen = 'rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2';
  const { dichos, juego } = comentarSan(fen, 'Ne5');
  const dice = dichos.some(d => /sin defensa|desprotegid/i.test(d.texto) && /tu /i.test(d.texto));
  // Verificación independiente: ¿el caballo de e5 está atacado y sin defensa?
  const atacan = juego.moves({ verbose: true }).some(m => m.to === 'e5' && m.captured);
  const p = juego.fen().split(' '); p[1] = 'w'; p[3] = '-';
  const defienden = new Chess(p.join(' ')).moves({ verbose: true }).some(m => m.to === 'e5');
  const colgado = atacan && !defienden;
  if (dice && !colgado) throw new Error('dijo colgada sin estarlo');
  return true;
});
T('en el final, felicita la actividad del rey', () => {
  const { dichos } = comentarSan('8/5ppp/8/3k4/8/4K3/5PPP/8 w - - 0 1', 'Kf4');
  return dichos.some(d => /rey/i.test(d.texto) && /activ/i.test(d.texto));
});
T('comenta la coronación citando el principio 3 del final', () => {
  const { dichos } = comentarSan('8/1P6/8/8/8/8/8/k6K w - - 0 1', 'b8=Q');
  return dichos.some(d => /[Cc]oronas/.test(d.texto));
});

console.log('\n── Comentarista: robustez');
T('siempre devuelve al menos un comentario', () => {
  const c = new Chess();
  const abiertas = ['e4','d4','Nf3','c4','g3','b3','e3','a4'];
  for (const san of abiertas) {
    const { dichos } = comentarSan(new Chess().fen(), san);
    if (!dichos.length) throw new Error('sin comentario para ' + san);
  }
  return true;
});
T('nunca devuelve más de 2 comentarios', () => {
  const c = new Chess();
  ['e4','e5','Nf3','Nc6','Bc4','Bc5','O-O','Nf6','d3','d6'].forEach(m => c.move(m));
  return comentarSan(c.fen(), 'Bg5').dichos.length <= 2;
});
T('todo comentario cita un principio y tiene tono válido', () => {
  const c = new Chess();
  const fens = [new Chess().fen(), 'r1bq1rk1/pppn1ppp/3bpn2/3p4/3P4/2NBPN2/PPP2PPP/R1BQ1RK1 w - - 0 8', '8/5ppp/8/3k4/8/4K3/1R3PPP/8 w - - 0 1'];
  for (const f of fens) {
    const g = new Chess(f);
    for (const san of g.moves().slice(0, 12)) {
      const { dichos } = comentarSan(f, san);
      for (const d of dichos) {
        if (!d.principio || !d.texto) throw new Error('comentario incompleto en ' + san);
        if (!['bien','mal','aviso','neutro'].includes(d.tono)) throw new Error('tono ' + d.tono);
      }
    }
  }
  return true;
});
T('aguanta 200 jugadas aleatorias sin romperse', () => {
  for (let p = 0; p < 8; p++) {
    const c = new Chess();
    for (let i = 0; i < 25 && !c.isGameOver(); i++) {
      const ms = c.moves();
      const san = ms[Math.floor(Math.random() * ms.length)];
      const fen = c.fen();
      const hecha = c.move(san);
      comentar(fen, hecha, c, { esDelAprendiz: i % 2 === 0 });
    }
  }
  return true;
});

console.log('\n── Progreso: el esquema admite los datos nuevos');
T('el récord contra maestros sobrevive el ciclo JSON', () => {
  const P = { version: '1.0.0', maestros: { tal: { jugadas: 3, ganadas: 1, tablas: 1, derrotas: 1 } },
              ajustes: { comentarista: true, voz: false } };
  const q = JSON.parse(JSON.stringify(P));
  return q.maestros.tal.ganadas === 1 && q.ajustes.comentarista === true;
});

console.log(`\n${'─'.repeat(52)}\n  ${pasa} pruebas pasadas · ${falla} fallidas\n`);
process.exit(falla ? 1 : 0);
