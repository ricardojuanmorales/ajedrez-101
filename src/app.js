/**
 * app.js — Ajedrez 101 · orquestación de la aplicación
 * Local-first: todo el estado vive en el navegador y se exporta a JSON.
 */
import { Chess } from 'chess.js';
import { Tablero3D } from './tablero3d.js';
import { MotorLocal, PERFIL_NIVEL } from './motor.js';
import { NIVELES, PRINCIPIOS, APERTURAS, HISTORIA, MAESTROS, QUIZ, sanAEspanol } from './contenido.js';
import { MAESTROS_JUGABLES, porId } from './maestros.js';
import { comentar, presentar, Voz } from './comentarista.js';
import BANCO from './banco-acertijos.json';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const el = (t, p = {}, ...h) => { const n = Object.assign(document.createElement(t), p); h.flat().forEach(c => c != null && n.append(c)); return n; };

const CLAVE = 'ajedrez101.progreso.v1';
const VERSION = '1.0.0';
const UNICODE = { wk:'♔',wq:'♕',wr:'♖',wb:'♗',wn:'♘',wp:'♙',bk:'♚',bq:'♛',br:'♜',bb:'♝',bn:'♞',bp:'♟' };

// ─────────────────────────────────────────────────────────
// ESTADO PERSISTENTE
// ─────────────────────────────────────────────────────────
const vacío = () => ({
  version: VERSION,
  creado: new Date().toISOString(),
  actualizado: new Date().toISOString(),
  aprendiz: { nombre: '', notacion: 'es' },
  ajustes: { tema: 'oscuro', contraste: 'normal', dislexia: 'no', tamaño: 1, animar: true,
             comentarista: true, voz: false },
  nivelActual: 1,
  niveles: {},          // n -> {acertijos:[ids], partidas:{jugadas,ganadas,tablas}, quiz:{mejor,intentos}, completado}
  acertijosResueltos: [],
  historial: [],        // partidas terminadas: {fecha,nivel,resultado,jugadas,pgn}
  bitacora: [],         // reflexiones del aprendiz (evaluación formativa del documento)
  maestros: {},         // id -> {jugadas, ganadas, tablas, derrotas}
});
function maestroD(id) {
  if (!P.maestros[id]) P.maestros[id] = { jugadas: 0, ganadas: 0, tablas: 0, derrotas: 0 };
  return P.maestros[id];
}

let P = cargar();
function cargar() {
  try {
    const j = JSON.parse(localStorage.getItem(CLAVE));
    if (j && j.version) return Object.assign(vacío(), j);
  } catch (e) {}
  return vacío();
}
function guardar() {
  P.actualizado = new Date().toISOString();
  try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch (e) { console.warn('Sin almacenamiento local', e); }
}
function nivelD(n) {
  if (!P.niveles[n]) P.niveles[n] = { acertijos: [], partidas: { jugadas: 0, ganadas: 0, tablas: 0 }, quiz: { mejor: 0, intentos: 0 }, completado: false };
  return P.niveles[n];
}

// ─────────────────────────────────────────────────────────
// ESTADO VOLÁTIL
// ─────────────────────────────────────────────────────────
const S = {
  juego: new Chess(),
  modo: 'leccion',        // leccion | libre | acertijo | quiz | maestro
  nivel: P.nivelActual,
  color: 'w',
  sel: null,
  puzzle: null,
  puzzleFallos: 0,
  pensando: false,
  revisiones: [],         // calidad de cada jugada del aprendiz
  verIdx: -1,             // navegación por el historial
  quiz: null,
  maestro: null,          // maestro al que se está retando
  comentarios: [],        // hilo del comentarista
};
let tablero;

// ─────────────────────────────────────────────────────────
// ARRANQUE
// ─────────────────────────────────────────────────────────
export function iniciar() {
  aplicarAjustes();
  tablero = new Tablero3D($('#lienzo'), alClicCasilla);
  conectarControles();
  irANivel(S.nivel);
  pintarTodo();
  if (!P.aprendiz.nombre) $('#dlg-bienvenida').showModal();
}

function aplicarAjustes() {
  const a = P.ajustes;
  document.documentElement.dataset.tema = a.tema === 'claro' ? 'claro' : 'oscuro';
  document.documentElement.dataset.contraste = a.contraste;
  document.documentElement.dataset.dislexia = a.dislexia;
  document.documentElement.style.setProperty('--tf', a.tamaño);
}

// ─────────────────────────────────────────────────────────
// MOTOR DE INTERACCIÓN CON EL TABLERO
// ─────────────────────────────────────────────────────────
function alClicCasilla(sq) {
  if (S.pensando || S.modo === 'quiz') return;
  if (S.verIdx !== -1) { S.verIdx = -1; pintarTablero(); }
  const j = S.juego;
  if (S.modo === 'libre' && j.turn() !== S.color) return;
  if (S.modo === 'acertijo' && j.turn() !== S.puzzle.turno) return;

  const pieza = j.get(sq);
  if (S.sel) {
    let legales = [];
    try { legales = j.moves({ square: S.sel, verbose: true }); } catch (e) {}
    const mv = legales.find(m => m.to === sq);
    if (mv) { intentarJugada(mv); S.sel = null; pintarTablero(); return; }
  }
  if (pieza && pieza.color === j.turn()) {
    S.sel = (S.sel === sq) ? null : sq;
  } else {
    S.sel = null;
  }
  pintarTablero();
}

function intentarJugada(mv) {
  const j = S.juego;
  const fenAntes = j.fen();

  if (mv.promotion || (mv.piece === 'p' && (mv.to[1] === '8' || mv.to[1] === '1'))) {
    elegirCoronacion(p => ejecutar({ ...mv, promotion: p }, fenAntes));
    return;
  }
  ejecutar(mv, fenAntes);
}

function ejecutar(mv, fenAntes) {
  const j = S.juego;
  // chess.js v1 LANZA ante una jugada ilegal en vez de devolver null.
  let hecha = null;
  try { hecha = j.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' }); }
  catch (e) { avisar('Esa jugada no es legal en esta posición.', 'mal'); return; }
  if (!hecha) return;

  if (S.modo === 'acertijo') return resolverAcertijo(hecha, fenAntes);

  // Revisión pedagógica de la jugada del aprendiz
  let r = null;
  if (S.nivel >= 5 || S.modo === 'maestro') {
    r = MotorLocal.revisarJugada(fenAntes, hecha.san, S.nivel >= 8 ? 3 : 2);
    if (r && r.clase !== 'ok' && !P.ajustes.comentarista)
      avisar(`${r.etiqueta}: perdiste ${(r.perdida / 100).toFixed(1)} puntos. La mejor era ${notar(r.mejor)}.`, r.clase === 'mal' ? 'mal' : 'aviso2');
    else if (!P.ajustes.comentarista) limpiarAviso();
  }
  S.revisiones.push(r);

  comentarJugada(fenAntes, hecha, { revision: r, esDelAprendiz: true });

  pintarTablero({ from: hecha.from, to: hecha.to });
  pintarNotacion(); pintarEstado();

  if (finPartida()) return;
  if (S.modo === 'libre' || S.modo === 'maestro') setTimeout(jugarMotor, 320);
}

// ─────────────────────────────────────────────────────────
// COMENTARISTA
// ─────────────────────────────────────────────────────────
function comentarJugada(fenAntes, hecha, opts) {
  if (!P.ajustes.comentarista) return;
  if (S.modo !== 'libre' && S.modo !== 'maestro') return;
  let dichos = [];
  try { dichos = comentar(fenAntes, hecha, S.juego, { ...opts, notar }); }
  catch (e) { console.warn('comentarista', e); return; }
  if (!dichos.length) return;
  const n = Math.ceil(S.juego.history().length / 2);
  for (const d of dichos)
    S.comentarios.unshift({ n, san: notar(hecha.san), quien: opts.esDelAprendiz ? 'tú' : (S.maestro ? S.maestro.nombre : 'motor'), ...d });
  S.comentarios = S.comentarios.slice(0, 40);
  if (opts.esDelAprendiz || dichos[0].prioridad >= 70) Voz.hablar(dichos[0].texto);
  pintarComentarios();
  $('#anuncio').textContent = dichos[0].texto;
}

function pintarComentarios() {
  const c = $('#comentarios');
  if (!c) return;
  c.hidden = !P.ajustes.comentarista || (S.modo !== 'libre' && S.modo !== 'maestro');
  c.textContent = '';
  if (c.hidden) return;
  if (!S.comentarios.length) {
    c.append(el('p', { className: 'tenue', style: 'margin:0;font-size:.85em', textContent: 'El comentarista analizará cada jugada y te dirá qué principio del taller aplica.' }));
    return;
  }
  for (const d of S.comentarios.slice(0, 6)) {
    c.append(el('div', { className: 'coment ' + d.tono },
      el('div', { className: 'coment-cab' },
        el('b', { textContent: `${d.n}. ${d.san}` }),
        el('span', { textContent: d.quien })),
      el('p', { textContent: d.texto }),
      el('span', { className: 'coment-pri', textContent: d.principio })));
  }
}

function jugarMotor() {
  const j = S.juego;
  if (j.isGameOver()) return;
  S.pensando = true; pintarEstado();
  setTimeout(() => {
    const fenAntes = j.fen();
    const mv = S.modo === 'maestro' && S.maestro
      ? MotorLocal.elegirJugadaMaestro(fenAntes, S.maestro, S.color === 'w' ? 'b' : 'w')
      : MotorLocal.elegirJugada(fenAntes, NIVELES[S.nivel - 1].motor || 1);
    S.pensando = false;
    if (!mv) return;
    let hecha; try { hecha = j.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' }); } catch (e) { return; }
    S.revisiones.push(null);
    comentarJugada(fenAntes, hecha, { esDelAprendiz: false });
    pintarTablero({ from: hecha.from, to: hecha.to });
    pintarNotacion(); pintarEstado();
    finPartida();
  }, 30);
}

function finPartida() {
  const j = S.juego;
  if (!j.isGameOver()) return false;
  let txt, clase = 'info', gané = false, tablas = false;
  if (j.isCheckmate()) {
    gané = j.turn() !== S.color;
    txt = gané ? '¡Jaque mate! Ganaste la partida.' : 'Jaque mate. Gana el motor. Revisa dónde se torció.';
    clase = gané ? 'ok' : 'mal';
  } else if (j.isStalemate()) { txt = 'Tablas por ahogado: sin jaque y sin jugadas legales.'; tablas = true; }
  else if (j.isInsufficientMaterial()) { txt = 'Tablas: material insuficiente para dar mate.'; tablas = true; }
  else if (j.isThreefoldRepetition()) { txt = 'Tablas por repetición de la posición tres veces.'; tablas = true; }
  else { txt = 'Tablas por la regla de las 50 jugadas.'; tablas = true; }

  avisar(txt, clase);
  if (S.modo === 'maestro' && S.maestro) {
    const d = maestroD(S.maestro.id);
    d.jugadas++;
    if (gané) d.ganadas++; else if (tablas) d.tablas++; else d.derrotas++;
    P.historial.push({
      fecha: new Date().toISOString(), nivel: S.nivel, maestro: S.maestro.id,
      resultado: gané ? 'victoria' : tablas ? 'tablas' : 'derrota',
      jugadas: Math.ceil(j.history().length / 2), pgn: j.pgn(),
    });
    avisar(gané ? `¡Has vencido a ${S.maestro.nombre}! ${txt}`
      : tablas ? `Tablas contra ${S.maestro.nombre}. ${txt}`
      : `${S.maestro.nombre} gana esta vez. ${S.maestro.consejo}`, clase);
    guardar(); pintarPanelDerecho();
    return true;
  }
  if (S.modo === 'libre') {
    const d = nivelD(S.nivel).partidas;
    d.jugadas++; if (gané) d.ganadas++; if (tablas) d.tablas++;
    P.historial.push({
      fecha: new Date().toISOString(), nivel: S.nivel,
      resultado: gané ? 'victoria' : tablas ? 'tablas' : 'derrota',
      jugadas: Math.ceil(j.history().length / 2), pgn: j.pgn(),
    });
    revisarDominio(); guardar(); pintarPanelDerecho();
  }
  return true;
}

// ─────────────────────────────────────────────────────────
// ACERTIJOS
// ─────────────────────────────────────────────────────────
function acertijosDeNivel(n) { return BANCO.filter(p => p.nivel === n); }

function cargarAcertijo(p) {
  S.modo = 'acertijo';
  S.puzzle = { ...p, turno: new Chess(p.fen).turn() };
  S.puzzleFallos = 0;
  S.juego = new Chess(p.fen);
  S.color = S.puzzle.turno;
  S.sel = null; S.revisiones = [];
  tablero.girar(S.color);
  pintarTablero(); pintarNotacion(); pintarEstado(); pintarPanelDerecho();
  const q = { mate1: 'Encuentra el mate en 1.', mate2: 'Encuentra el mate en 2 (forzado).', gana: 'Encuentra la jugada que gana material.' };
  avisar(`${p.rotulo}. ${q[p.tipo]} Juegan ${S.color === 'w' ? 'las blancas' : 'las negras'}.`, 'info');
}

function resolverAcertijo(hecha, fenAntes) {
  const p = S.puzzle;
  const correcta = p.solucion[0];
  if (hecha.san === correcta) {
    if (!P.acertijosResueltos.includes(p.id)) {
      P.acertijosResueltos.push(p.id);
      const d = nivelD(p.nivel);
      if (!d.acertijos.includes(p.id)) d.acertijos.push(p.id);
      revisarDominio(); guardar();
    }
    pintarTablero({ from: hecha.from, to: hecha.to });
    const extra = p.tipo === 'mate2' && p.linea ? ` Contra cualquier defensa hay mate: ${p.linea.map(l => l.split(' ').map(notar).join(' ')).join(' / ')}` : '';
    avisar(`¡Correcto! ${notar(correcta)} ${p.tipo === 'gana' ? 'gana material.' : 'da mate.'}${extra}`, 'ok');
    pintarPanelDerecho();
    setTimeout(siguienteAcertijo, 2200);
  } else {
    S.puzzleFallos++;
    S.juego = new Chess(p.fen);
    pintarTablero();
    const pista = S.puzzleFallos >= 2
      ? ` Pista: la jugada empieza con ${notar(correcta)[0] === correcta[0] && /[a-h]/.test(correcta[0]) ? 'un peón' : 'la pieza ' + notar(correcta)[0]}.`
      : '';
    avisar(`${notar(hecha.san)} no resuelve. Inténtalo otra vez.${pista}`, 'mal');
  }
  pintarNotacion(); pintarEstado();
}

function siguienteAcertijo() {
  const lista = acertijosDeNivel(S.nivel);
  const pend = lista.filter(p => !P.acertijosResueltos.includes(p.id));
  if (!pend.length) { avisar('¡Completaste todos los acertijos de este nivel!', 'ok'); return; }
  cargarAcertijo(pend[Math.floor(Math.random() * pend.length)]);
}

// ─────────────────────────────────────────────────────────
// DOMINIO Y DESBLOQUEO
// ─────────────────────────────────────────────────────────
function progresoNivel(n) {
  const N = NIVELES[n - 1], d = nivelD(n), req = N.dominio;
  const total = acertijosDeNivel(n).length;
  const metaAcert = Math.min(req.acertijos, total);
  return {
    acertijos: { hecho: d.acertijos.length, meta: metaAcert },
    partidas: { hecho: d.partidas.ganadas + d.partidas.tablas, meta: req.partidas },
    quiz: { hecho: d.quiz.mejor, meta: req.quiz },
    pct: Math.round(100 * (
      (metaAcert ? Math.min(1, d.acertijos.length / metaAcert) : 1) +
      (req.partidas ? Math.min(1, (d.partidas.ganadas + d.partidas.tablas) / req.partidas) : 1) +
      (req.quiz ? Math.min(1, d.quiz.mejor / req.quiz) : 1)
    ) / 3),
  };
}
function revisarDominio() {
  for (let n = 1; n <= 10; n++) {
    const p = progresoNivel(n);
    nivelD(n).completado = p.pct >= 100;
  }
  const sig = NIVELES.find(N => !nivelD(N.n).completado);
  P.nivelActual = sig ? sig.n : 10;
}
function desbloqueado(n) { return n === 1 || nivelD(n - 1).completado || n <= P.nivelActual; }

// ─────────────────────────────────────────────────────────
// NAVEGACIÓN
// ─────────────────────────────────────────────────────────
function irANivel(n) {
  S.nivel = n; S.modo = 'leccion';
  S.juego = new Chess(); S.color = 'w'; S.sel = null; S.revisiones = [];
  S.puzzle = null; S.quiz = null; S.maestro = null; S.comentarios = [];
  tablero.girar('w');
  pintarTodo();
  limpiarAviso();
  $('#tab-aprender').click();
}

function nuevaPartida() {
  S.modo = 'libre'; S.maestro = null; S.comentarios = [];
  S.juego = new Chess(); S.sel = null; S.revisiones = []; S.puzzle = null;
  S.color = $('#sel-color').value === 'aleatorio' ? (Math.random() < .5 ? 'w' : 'b') : $('#sel-color').value;
  tablero.girar(S.color);
  pintarTodo(); pintarComentarios();
  const cfg = PERFIL_NIVEL[NIVELES[S.nivel - 1].motor || 1];
  avisar(`Partida nueva contra el motor en fuerza «${cfg.nombre}». Juegas con ${S.color === 'w' ? 'blancas' : 'negras'}.`, 'info');
  if (S.color === 'b') setTimeout(jugarMotor, 500);
}

/** Reta a un gran maestro: mismo tablero, personalidad distinta. */
function retarMaestro(id) {
  const M = porId(id);
  if (!M) return;
  S.modo = 'maestro'; S.maestro = M; S.comentarios = [];
  S.juego = new Chess(); S.sel = null; S.revisiones = []; S.puzzle = null;
  S.color = $('#sel-color').value === 'aleatorio' ? (Math.random() < .5 ? 'w' : 'b') : $('#sel-color').value;
  tablero.girar(S.color);
  pestaña = 'maestros'; sincronizarTabs();
  pintarTodo(); pintarComentarios();
  avisar(presentar(M), 'info');
  Voz.hablar(`Retas a ${M.nombre}. ${M.consejo}`);
  if (S.color === 'b') setTimeout(jugarMotor, 700);
}

function tabMaestros(c) {
  c.append(el('h2', { textContent: 'Retar a un gran maestro' }));
  c.append(el('p', { className: 'tenue', textContent: 'Cada maestro no es el motor más fuerte o más débil: es un estilo distinto. Cada uno practica un principio del taller.' }));
  if (S.maestro) {
    const d = maestroD(S.maestro.id);
    c.append(el('div', { className: 'tarjeta', style: 'border-color:var(--acento)' },
      el('h4', { textContent: 'Partida en curso: ' + S.maestro.nombre }),
      el('p', { style: 'margin:0 0 6px;font-size:.86em;font-style:italic', textContent: '«' + S.maestro.lema + '»' }),
      el('p', { style: 'margin:0;font-size:.86em', textContent: S.maestro.consejo }),
      el('p', { className: 'tenue', style: 'margin:6px 0 0;font-size:.78em', textContent: `Tu récord: ${d.ganadas}G ${d.tablas}T ${d.derrotas}P` })));
  }
  for (const M of MAESTROS_JUGABLES) {
    const d = maestroD(M.id);
    const activo = S.maestro && S.maestro.id === M.id;
    const t = el('div', { className: 'tarjeta' + (activo ? ' activo' : '') },
      el('h4', { textContent: M.nombre }),
      el('p', { className: 'tenue', style: 'margin:0 0 5px;font-size:.78em', textContent: `${M.pais} · ${M.años} · fuerza sugerida: nivel ${M.nivelSugerido}` }),
      el('p', { style: 'margin:0 0 6px;font-size:.85em;font-style:italic', textContent: '«' + M.lema + '»' }),
      el('span', { className: 'pill', textContent: M.principio }),
      el('div', { style: 'display:flex;gap:6px;align-items:center;margin-top:9px;flex-wrap:wrap' },
        el('button', { className: 'btn chico p', textContent: activo ? 'Reiniciar reto' : 'Retar', onclick: () => retarMaestro(M.id) }),
        el('span', { className: 'tenue', style: 'font-size:.78em', textContent: d.jugadas ? `${d.ganadas}G ${d.tablas}T ${d.derrotas}P` : 'sin jugar' })));
    c.append(t);
  }
}

// ─────────────────────────────────────────────────────────
// PINTADO
// ─────────────────────────────────────────────────────────
function notar(san) { return P.aprendiz.notacion === 'es' ? sanAEspanol(san) : san; }

function pintarTodo() { pintarTablero(); pintarNotacion(); pintarEstado(); pintarPanelDerecho(); }

function pintarTablero(anim) {
  const j = vistaActual();
  tablero.sincronizar(j.board(), P.ajustes.animar ? anim : null);
  const marcas = [];
  const h = j.history({ verbose: true });
  const ult = h[h.length - 1];
  if (ult) { marcas.push({ casilla: ult.from, tipo: 'ultima' }, { casilla: ult.to, tipo: 'ultima' }); }
  if (S.sel) {
    marcas.push({ casilla: S.sel, tipo: 'origen' });
    let legales = [];
    try { legales = j.moves({ square: S.sel, verbose: true }); } catch (e) {}
    for (const m of legales) marcas.push({ casilla: m.to, tipo: m.captured ? 'captura' : 'destino' });
  }
  if (j.isCheck()) {
    for (const fila of j.board()) for (const sq of fila)
      if (sq && sq.type === 'k' && sq.color === j.turn()) marcas.push({ casilla: sq.square, tipo: 'jaque' });
  }
  tablero.resaltar(marcas);
}

function vistaActual() {
  if (S.verIdx === -1) return S.juego;
  const c = new Chess();
  S.juego.history().slice(0, S.verIdx + 1).forEach(m => c.move(m));
  return c;
}

function pintarNotacion() {
  const j = S.juego;
  const h = j.history({ verbose: true });
  const cuerpo = $('#notacion-cuerpo');
  cuerpo.textContent = '';
  for (let i = 0; i < h.length; i += 2) {
    const tr = el('tr');
    if (S.verIdx === i || S.verIdx === i + 1) tr.className = 'actual';
    tr.append(el('td', { className: 'num', textContent: (i / 2 + 1) + '.' }));
    for (const k of [i, i + 1]) {
      const td = el('td');
      if (h[k]) {
        const r = S.revisiones[k];
        const b = el('button', {
          textContent: notar(h[k].san),
          className: r ? 'marca-' + r.clase : '',
          title: r ? `${r.etiqueta}${r.mejorEsIgual ? '' : ' · mejor: ' + notar(r.mejor)}` : '',
          onclick: () => { S.verIdx = (S.verIdx === k ? -1 : k); pintarTablero(); pintarNotacion(); },
        });
        b.setAttribute('aria-label', `Jugada ${Math.floor(k / 2) + 1} de ${k % 2 ? 'negras' : 'blancas'}: ${notar(h[k].san)}`);
        td.append(b);
      }
      tr.append(td);
    }
    cuerpo.append(tr);
  }
  if (!h.length) cuerpo.append(el('tr', {}, el('td', { colSpan: 3, className: 'tenue', textContent: 'Aún no hay jugadas.' })));
  $('#notacion-tabla').parentElement.scrollTop = 1e6;

  // Piezas capturadas
  const vivas = {}; for (const f of j.board()) for (const s of f) if (s) vivas[s.color + s.type] = (vivas[s.color + s.type] || 0) + 1;
  const inicio = { wp:8,wn:2,wb:2,wr:2,wq:1,bp:8,bn:2,bb:2,br:2,bq:1 };
  const val = { p:1,n:3,b:3,r:5,q:9 };
  let capB = '', capN = '', matB = 0, matN = 0;
  for (const k in inicio) {
    const falt = inicio[k] - (vivas[k] || 0);
    if (falt > 0) {
      const s = UNICODE[k].repeat(falt);
      if (k[0] === 'w') { capN += s; matN += falt * val[k[1]]; } else { capB += s; matB += falt * val[k[1]]; }
    }
  }
  const dif = matB - matN;
  $('#cap-blancas').textContent = capB + (dif > 0 ? ` +${dif}` : '');
  $('#cap-negras').textContent = capN + (dif < 0 ? ` +${-dif}` : '');
  const ev = MotorLocal.evaluarPosicion(j.fen());
  $('#evaluacion').textContent = ev.texto;
}

function pintarEstado() {
  const j = S.juego;
  const t = j.turn();
  $('#turno-color').className = t === 'w' ? 'b' : 'n';
  $('#turno-texto').textContent = S.pensando ? 'El motor está pensando…'
    : j.isGameOver() ? 'Partida terminada'
    : `Mueven las ${t === 'w' ? 'blancas' : 'negras'}${j.isCheck() ? ' · ¡JAQUE!' : ''}`;
  $('#modo-texto').textContent = S.modo === 'maestro' && S.maestro ? 'Reto: ' + S.maestro.nombre.split(' ').pop()
    : { leccion: 'Lección', libre: 'Partida libre', acertijo: 'Acertijo', quiz: 'Quiz' }[S.modo];
  $('#nivel-texto').textContent = `Nivel ${S.nivel} · ${NIVELES[S.nivel - 1].nombre}`;
  $('#anuncio').textContent = $('#turno-texto').textContent;
}

function avisar(txt, clase = 'info') {
  const c = $('#aviso');
  c.className = 'aviso ' + clase;
  c.textContent = txt;
  c.hidden = false;
  $('#anuncio').textContent = txt;
}
function limpiarAviso() { $('#aviso').hidden = true; }

// ─────────────────────────────────────────────────────────
// PANEL DERECHO (pestañas)
// ─────────────────────────────────────────────────────────
let pestaña = 'aprender';

function pintarPanelDerecho() {
  const c = $('#panel-der');
  c.textContent = '';
  const tabs = { niveles: tabNiveles, aprender: tabAprender, acertijos: tabAcertijos,
                 maestros: tabMaestros, historia: tabHistoria, progreso: tabProgreso };
  (tabs[pestaña] || tabAprender)(c);
}

function tabNiveles(c) {
  c.append(el('h2', { textContent: 'Ruta de 10 niveles' }));
  c.append(el('p', { className: 'tenue', textContent: 'Cada nivel se desbloquea al dominar el anterior: acertijos + partidas + quiz.' }));
  for (const N of NIVELES) {
    const pr = progresoNivel(N.n), ok = desbloqueado(N.n), hecho = nivelD(N.n).completado;
    const b = el('button', { className: 'nivel' + (hecho ? ' hecho' : ''), disabled: !ok, onclick: () => irANivel(N.n) });
    b.setAttribute('aria-current', String(N.n === S.nivel));
    b.append(
      el('span', { className: 'n', textContent: hecho ? '✓' : N.n }),
      el('span', { className: 't' },
        el('b', { textContent: N.nombre }),
        el('span', { textContent: ok ? `${N.estacion} · ${pr.pct}% dominado` : 'Bloqueado — completa el nivel anterior' })
      )
    );
    c.append(b);
  }
}

function tabAprender(c) {
  const N = NIVELES[S.nivel - 1];
  c.append(el('h2', { textContent: `Nivel ${N.n} · ${N.nombre}` }));
  c.append(el('div', {}, el('span', { className: 'pill on', textContent: N.estacion }), el('span', { className: 'pill', textContent: N.origen })));
  c.append(el('div', { className: 'tarjeta' }, el('h4', { textContent: 'Meta del nivel' }), el('p', { textContent: N.meta, style: 'margin:0;font-size:.92em' })));

  c.append(el('h3', { textContent: 'Ideas clave' }));
  const ul = el('ol', { className: 'principios' });
  N.ideas.forEach(i => ul.append(el('li', { textContent: i })));
  c.append(ul);

  if (N.principios) {
    const bloque = PRINCIPIOS[N.principios];
    c.append(el('h3', { textContent: bloque.titulo }));
    const ol = el('ol', { className: 'principios' });
    bloque.lista.forEach(t => ol.append(el('li', { textContent: t })));
    c.append(ol);
  }
  if (N.n === 6) {
    c.append(el('h3', { textContent: 'Salidas clásicas' }));
    for (const a of APERTURAS) {
      const t = el('div', { className: 'tarjeta' },
        el('h4', { textContent: a.nombre }),
        el('p', { className: 'tenue', style: 'margin:0 0 6px', textContent: a.jugadas.map(notar).join(' ') + ' · ' + a.familia }),
        el('p', { style: 'margin:0;font-size:.86em', textContent: a.idea }),
        el('button', { className: 'btn chico', textContent: 'Ver en el tablero', style: 'margin-top:8px', onclick: () => mostrarApertura(a) })
      );
      c.append(t);
    }
  }
  c.append(el('h3', { textContent: 'Practicar' }));
  const acc = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
  if (acertijosDeNivel(N.n).length) acc.append(el('button', { className: 'btn p', textContent: 'Resolver acertijos', onclick: () => { pestaña = 'acertijos'; sincronizarTabs(); siguienteAcertijo(); } }));
  if (N.motor) acc.append(el('button', { className: 'btn', textContent: 'Jugar partida', onclick: nuevaPartida }));
  acc.append(el('button', { className: 'btn', textContent: 'Hacer el quiz', onclick: () => iniciarQuiz(N.n) }));
  c.append(acc);
}

function mostrarApertura(a) {
  S.modo = 'leccion'; S.juego = new Chess(); S.revisiones = []; S.sel = null;
  tablero.girar('w');
  let i = 0;
  const paso = () => {
    if (i >= a.jugadas.length) { avisar(`${a.nombre}: ${a.idea}`, 'info'); return; }
    const m = S.juego.move(a.jugadas[i]);
    S.revisiones.push(null);
    pintarTablero({ from: m.from, to: m.to }); pintarNotacion(); pintarEstado();
    i++; setTimeout(paso, 620);
  };
  paso();
}

function tabAcertijos(c) {
  c.append(el('h2', { textContent: 'Acertijos' }));
  c.append(el('p', { className: 'tenue', textContent: 'Todas las posiciones fueron generadas por búsqueda y verificadas con las reglas oficiales: la solución existe y es única.' }));
  if (S.puzzle) {
    const p = S.puzzle;
    c.append(el('div', { className: 'tarjeta' },
      el('h4', { textContent: p.rotulo }),
      el('p', { className: 'tenue', style: 'margin:0', textContent: `${p.piezas} piezas · nivel ${p.nivel} · ${p.id}` }),
      el('div', { style: 'display:flex;gap:6px;margin-top:9px;flex-wrap:wrap' },
        el('button', { className: 'btn chico', textContent: 'Reiniciar', onclick: () => cargarAcertijo(p) }),
        el('button', { className: 'btn chico', textContent: 'Ver solución', onclick: () => { avisar(`Solución: ${notar(p.solucion[0])}`, 'aviso2'); } }),
        el('button', { className: 'btn chico p', textContent: 'Siguiente', onclick: siguienteAcertijo }),
      )
    ));
  }
  for (let n = 1; n <= 10; n++) {
    const lista = acertijosDeNivel(n);
    if (!lista.length) continue;
    const hechos = lista.filter(p => P.acertijosResueltos.includes(p.id)).length;
    c.append(el('h3', { textContent: `Nivel ${n} — ${hechos}/${lista.length}` }));
    const g = el('div', { style: 'display:flex;flex-wrap:wrap;gap:5px' });
    lista.forEach((p, i) => {
      const ok = P.acertijosResueltos.includes(p.id);
      const b = el('button', {
        className: 'btn chico' + (ok ? ' p' : ''), textContent: ok ? '✓' : String(i + 1),
        disabled: !desbloqueado(n), title: p.rotulo,
        onclick: () => cargarAcertijo(p),
      });
      b.setAttribute('aria-label', `Acertijo ${i + 1} del nivel ${n}: ${p.rotulo}${ok ? ', resuelto' : ''}`);
      g.append(b);
    });
    c.append(g);
  }
}

function tabHistoria(c) {
  c.append(el('h2', { textContent: 'Historia y grandes maestros' }));
  c.append(el('h3', { textContent: 'Línea del tiempo' }));
  for (const h of HISTORIA)
    c.append(el('div', { className: 'tarjeta' }, el('h4', { textContent: h.era }), el('p', { style: 'margin:0;font-size:.88em', textContent: h.texto })));
  c.append(el('h3', { textContent: 'Los grandes maestros' }));
  for (const m of MAESTROS)
    c.append(el('div', { className: 'maestro' },
      el('b', { textContent: m.nombre }),
      el('div', { className: 'meta', textContent: `${m.pais} · ${m.años} · ${m.titulo}` }),
      el('p', { textContent: m.aporte })));
}

function tabProgreso(c) {
  c.append(el('h2', { textContent: 'Mi progreso' }));
  const tot = NIVELES.filter(N => nivelD(N.n).completado).length;
  c.append(el('div', { className: 'tarjeta' },
    el('h4', { textContent: P.aprendiz.nombre || 'Aprendiz' }),
    el('p', { className: 'tenue', style: 'margin:0 0 6px', textContent: `${tot}/10 niveles · ${P.acertijosResueltos.length} acertijos · ${P.historial.length} partidas` }),
    el('div', { className: 'barra' }, el('i', { style: `width:${tot * 10}%` }))));

  for (const N of NIVELES) {
    const p = progresoNivel(N.n);
    const d = nivelD(N.n);
    c.append(el('div', { className: 'tarjeta' },
      el('h4', { textContent: `${N.n}. ${N.nombre}` }),
      el('div', { className: 'barra' }, el('i', { style: `width:${p.pct}%` })),
      el('p', { className: 'tenue', style: 'margin:4px 0 0;font-size:.82em',
        textContent: `Acertijos ${p.acertijos.hecho}/${p.acertijos.meta} · Partidas ${p.partidas.hecho}/${p.partidas.meta} · Quiz ${p.quiz.hecho}/${p.quiz.meta} · Récord partidas: ${d.partidas.ganadas}G ${d.partidas.tablas}T ${d.partidas.jugadas - d.partidas.ganadas - d.partidas.tablas}P` })));
  }

  c.append(el('h3', { textContent: 'Bitácora de reflexión' }));
  c.append(el('p', { className: 'tenue', textContent: 'El documento pide evaluación en cada sesión. Anota qué aprendiste hoy.' }));
  const ta = el('textarea', { rows: 3, style: 'width:100%;background:var(--panel2);color:var(--texto);border:1px solid var(--borde);border-radius:8px;padding:8px', placeholder: 'Hoy aprendí…' });
  c.append(ta, el('button', {
    className: 'btn chico', textContent: 'Guardar nota', style: 'margin-top:6px',
    onclick: () => { if (!ta.value.trim()) return; P.bitacora.unshift({ fecha: new Date().toISOString(), nivel: S.nivel, texto: ta.value.trim() }); guardar(); pintarPanelDerecho(); }
  }));
  for (const b of P.bitacora.slice(0, 12))
    c.append(el('div', { className: 'tarjeta' },
      el('p', { className: 'tenue', style: 'margin:0;font-size:.76em', textContent: `${new Date(b.fecha).toLocaleString('es')} · Nivel ${b.nivel}` }),
      el('p', { style: 'margin:3px 0 0;font-size:.88em', textContent: b.texto })));

  c.append(el('h3', { textContent: 'Historial de partidas' }));
  if (!P.historial.length) c.append(el('p', { className: 'tenue', textContent: 'Todavía no has terminado ninguna partida.' }));
  for (const h of [...P.historial].reverse().slice(0, 15))
    c.append(el('div', { className: 'tarjeta' },
      el('p', { style: 'margin:0;font-size:.86em', textContent: `${h.resultado.toUpperCase()} · Nivel ${h.nivel} · ${h.jugadas} jugadas` }),
      el('p', { className: 'tenue', style: 'margin:2px 0 0;font-size:.76em', textContent: new Date(h.fecha).toLocaleString('es') })));
}

// ─────────────────────────────────────────────────────────
// QUIZ
// ─────────────────────────────────────────────────────────
function iniciarQuiz(n) {
  S.modo = 'quiz';
  S.quiz = { nivel: n, i: 0, aciertos: 0, preguntas: QUIZ[n] };
  pestaña = 'aprender'; sincronizarTabs();
  pintarQuiz(); pintarEstado();
}
function pintarQuiz() {
  const c = $('#panel-der'); c.textContent = '';
  const q = S.quiz;
  if (q.i >= q.preguntas.length) {
    const d = nivelD(q.nivel).quiz;
    d.intentos++; d.mejor = Math.max(d.mejor, q.aciertos);
    revisarDominio(); guardar();
    c.append(el('h2', { textContent: 'Resultado del quiz' }));
    c.append(el('div', { className: 'aviso ' + (q.aciertos === q.preguntas.length ? 'ok' : 'aviso2'), textContent: `${q.aciertos} de ${q.preguntas.length} correctas.` }));
    c.append(el('button', { className: 'btn p', textContent: 'Repetir', onclick: () => iniciarQuiz(q.nivel) }));
    c.append(el('button', { className: 'btn', textContent: 'Volver', style: 'margin-left:6px', onclick: () => { S.modo = 'leccion'; pintarPanelDerecho(); pintarEstado(); } }));
    return;
  }
  const p = q.preguntas[q.i];
  c.append(el('h2', { textContent: `Quiz · pregunta ${q.i + 1} de ${q.preguntas.length}` }));
  c.append(el('div', { className: 'barra' }, el('i', { style: `width:${100 * q.i / q.preguntas.length}%` })));
  c.append(el('p', { style: 'font-weight:600;margin-top:14px', textContent: p.p }));
  p.o.forEach((o, i) => {
    const b = el('button', { className: 'quiz-op', textContent: o, onclick: () => {
      $$('.quiz-op').forEach(x => x.disabled = true);
      b.classList.add(i === p.r ? 'bien' : 'mal');
      if (i !== p.r) $$('.quiz-op')[p.r].classList.add('bien');
      if (i === p.r) q.aciertos++;
      setTimeout(() => { q.i++; pintarQuiz(); }, 900);
    } });
    c.append(b);
  });
}

// ─────────────────────────────────────────────────────────
// CORONACIÓN
// ─────────────────────────────────────────────────────────
function elegirCoronacion(cb) {
  const d = $('#dlg-corona');
  $('#corona-ops').textContent = '';
  const nombres = { q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo' };
  for (const p of ['q', 'r', 'b', 'n']) {
    $('#corona-ops').append(el('button', {
      className: 'btn', style: 'font-size:1.9em;padding:10px 16px',
      textContent: UNICODE[S.juego.turn() + p], title: nombres[p],
      onclick: () => { d.close(); cb(p); },
    }));
  }
  d.showModal();
}

// ─────────────────────────────────────────────────────────
// EXPORTAR / IMPORTAR JSON
// ─────────────────────────────────────────────────────────
function exportar() {
  const datos = {
    ...P,
    exportado: new Date().toISOString(),
    aplicacion: 'Ajedrez 101',
    esquema: 'ajedrez101/progreso/1.0.0',
    resumen: {
      nivelesCompletados: NIVELES.filter(N => nivelD(N.n).completado).map(N => N.n),
      acertijos: P.acertijosResueltos.length,
      partidas: P.historial.length,
      porcentajePorNivel: Object.fromEntries(NIVELES.map(N => [N.n, progresoNivel(N.n).pct])),
    },
  };
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `ajedrez101-progreso-${new Date().toISOString().slice(0, 10)}.json` });
  a.click(); URL.revokeObjectURL(a.href);
  avisar('Progreso exportado. El archivo JSON es tuyo: guárdalo donde quieras.', 'ok');
}

function importar(archivo) {
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const j = JSON.parse(fr.result);
      if (!j.version && !j.esquema) throw new Error('formato');
      P = Object.assign(vacío(), j);
      guardar(); aplicarAjustes(); revisarDominio();
      S.nivel = P.nivelActual; irANivel(S.nivel);
      avisar('Progreso importado correctamente.', 'ok');
    } catch (e) { avisar('Ese archivo no es un progreso válido de Ajedrez 101.', 'mal'); }
  };
  fr.readAsText(archivo);
}

// ─────────────────────────────────────────────────────────
// CONTROLES
// ─────────────────────────────────────────────────────────
function sincronizarTabs() {
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === pestaña)));
  pintarPanelDerecho();
}

function conectarControles() {
  $$('.tabs button').forEach(b => b.onclick = () => { pestaña = b.dataset.tab; sincronizarTabs(); });
  $('#btn-nueva').onclick = nuevaPartida;
  $('#btn-deshacer').onclick = () => {
    if (S.modo === 'acertijo') { S.juego = new Chess(S.puzzle.fen); pintarTodo(); return; }
    S.juego.undo(); S.revisiones.pop();
    if (S.modo === 'libre' && S.juego.turn() !== S.color) { S.juego.undo(); S.revisiones.pop(); }
    S.sel = null; pintarTodo();
  };
  $('#btn-girar').onclick = () => tablero.girar(tablero.orientacion === 'w' ? 'b' : 'w');
  $('#btn-cenital').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); tablero.vistaCenital(on); };
  $('#btn-pista').onclick = () => {
    if (S.modo === 'acertijo') { avisar(`Pista: la solución mueve ${notar(S.puzzle.solucion[0])[0]}…`, 'aviso2'); return; }
    const mv = MotorLocal.elegirJugada(S.juego.fen(), 10);
    if (mv) { avisar(`Sugerencia: ${notar(mv.san)}`, 'info'); S.sel = mv.from; pintarTablero(); }
  };
  $('#btn-exportar').onclick = exportar;
  $('#in-importar').onchange = e => { if (e.target.files[0]) importar(e.target.files[0]); e.target.value = ''; };
  $('#btn-ajustes').onclick = () => $('#dlg-ajustes').showModal();
  $('#btn-ayuda').onclick = () => $('#dlg-ayuda').showModal();

  $('#sel-notacion').value = P.aprendiz.notacion;
  $('#sel-notacion').onchange = e => { P.aprendiz.notacion = e.target.value; guardar(); pintarNotacion(); pintarPanelDerecho(); };
  $('#sel-tema').value = P.ajustes.tema;
  $('#sel-tema').onchange = e => { P.ajustes.tema = e.target.value; guardar(); aplicarAjustes(); };
  $('#sel-contraste').value = P.ajustes.contraste;
  $('#sel-contraste').onchange = e => { P.ajustes.contraste = e.target.value; guardar(); aplicarAjustes(); };
  $('#sel-dislexia').value = P.ajustes.dislexia;
  $('#sel-dislexia').onchange = e => { P.ajustes.dislexia = e.target.value; guardar(); aplicarAjustes(); };
  $('#in-tamano').value = P.ajustes.tamaño;
  $('#in-tamano').oninput = e => { P.ajustes.tamaño = +e.target.value; guardar(); aplicarAjustes(); setTimeout(() => tablero.redimensionar(), 60); };
  $('#chk-animar').checked = P.ajustes.animar;
  $('#chk-animar').onchange = e => { P.ajustes.animar = e.target.checked; guardar(); };

  // Comentarista
  const sincComent = () => {
    $('#btn-comentarista').setAttribute('aria-pressed', String(!!P.ajustes.comentarista));
    $('#btn-comentarista').textContent = 'Comentarista: ' + (P.ajustes.comentarista ? 'sí' : 'no');
    $('#btn-voz').hidden = !P.ajustes.comentarista;
    $('#btn-voz').setAttribute('aria-pressed', String(!!P.ajustes.voz));
    $('#btn-voz').textContent = P.ajustes.voz ? 'Voz: sí' : 'Voz: no';
    Voz.activa = !!P.ajustes.voz;
    pintarComentarios();
  };
  $('#btn-comentarista').onclick = () => { P.ajustes.comentarista = !P.ajustes.comentarista; if (!P.ajustes.comentarista) Voz.callar(); guardar(); sincComent(); };
  $('#btn-voz').onclick = () => { P.ajustes.voz = !P.ajustes.voz; if (!P.ajustes.voz) Voz.callar(); guardar(); sincComent(); };
  sincComent();

  $('#btn-borrar').onclick = () => {
    if (!confirm('¿Borrar todo el progreso guardado en este navegador? Exporta antes si quieres conservarlo.')) return;
    localStorage.removeItem(CLAVE); P = vacío(); guardar(); S.nivel = 1; irANivel(1);
  };

  $('#form-bienvenida').onsubmit = e => {
    e.preventDefault();
    P.aprendiz.nombre = $('#in-nombre').value.trim() || 'Aprendiz';
    guardar(); $('#dlg-bienvenida').close(); pintarPanelDerecho();
  };

  // Jugada escrita: accesibilidad total por teclado y práctica de notación
  $('#form-jugada').onsubmit = e => {
    e.preventDefault();
    const txt = $('#in-jugada').value.trim();
    if (!txt) return;
    // Acepta notación española (Cf3, Txd5, e8=D) y también internacional o "e2e4"
    const ES = { R:'K', D:'Q', T:'R', A:'B', C:'N' };
    const intl = txt.replace(/^[RDTAC]/, l => ES[l]).replace(/=([RDTAC])/, (_, l) => '=' + ES[l]);
    const j = S.juego;
    const cand = j.moves({ verbose: true }).find(m => m.san === intl || m.san === txt || m.san.replace(/[+#]/, '') === intl || m.from + m.to === txt.toLowerCase());
    if (!cand) { avisar(`No entiendo «${txt}» o no es legal aquí. Ejemplos: ${j.moves().slice(0, 4).map(notar).join(', ')}`, 'mal'); return; }
    $('#in-jugada').value = '';
    intentarJugada(cand);
  };

  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select')) return;
    if (e.key === 'ArrowLeft') { S.verIdx = Math.max(-1, (S.verIdx === -1 ? S.juego.history().length : S.verIdx) - 1); pintarTablero(); pintarNotacion(); }
    if (e.key === 'ArrowRight') { const n = S.juego.history().length; S.verIdx = S.verIdx + 1 >= n ? -1 : S.verIdx + 1; pintarTablero(); pintarNotacion(); }
    if (e.key === 'f') $('#btn-girar').click();
    if (e.key === '?') $('#btn-ayuda').click();
  });
}
