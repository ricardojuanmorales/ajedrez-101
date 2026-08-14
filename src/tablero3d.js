/**
 * tablero3d.js — Tablero 3D con piezas Staunton torneadas por código.
 * Sin assets binarios: cada pieza se genera por revolución de un perfil (LatheGeometry),
 * igual que un torno de madera real. 100% local-first.
 */
import * as THREE from 'three';

const CLARO = 0xf0d9b5, OSCURO = 0xb58863;
const BLANCA = 0xf7f2e8, NEGRA = 0x2d2926;

/** Perfiles de torneado: pares [radio, altura] de abajo hacia arriba. */
const PERFILES = {
  p: [[.00,.00],[.26,.00],[.28,.05],[.22,.10],[.14,.14],[.12,.30],[.17,.36],[.10,.40],[.09,.44],[.17,.50],[.17,.56],[.00,.56]],
  r: [[.00,.00],[.30,.00],[.32,.06],[.24,.12],[.20,.18],[.19,.52],[.26,.58],[.30,.62],[.30,.72],[.00,.72]],
  n: [[.00,.00],[.30,.00],[.32,.06],[.24,.12],[.20,.20],[.18,.34],[.00,.34]],
  b: [[.00,.00],[.29,.00],[.31,.06],[.23,.12],[.18,.18],[.13,.46],[.21,.54],[.19,.60],[.12,.64],[.13,.72],[.07,.80],[.00,.84]],
  q: [[.00,.00],[.34,.00],[.36,.06],[.27,.13],[.20,.22],[.14,.56],[.20,.62],[.26,.72],[.28,.82],[.20,.88],[.00,.90]],
  k: [[.00,.00],[.35,.00],[.37,.06],[.28,.13],[.21,.24],[.14,.60],[.20,.66],[.27,.76],[.28,.86],[.20,.92],[.00,.94]],
};

function torno(perfil, escala) {
  const pts = perfil.map(([x, y]) => new THREE.Vector2(x * escala, y * escala));
  const g = new THREE.LatheGeometry(pts, 40);
  g.computeVertexNormals();
  return g;
}

/** Silueta de cabeza de caballo, extruida. */
function cabezaCaballo(escala) {
  const s = new THREE.Shape();
  s.moveTo(-.17, 0); s.lineTo(.17, 0);
  s.lineTo(.19, .10); s.lineTo(.14, .20);
  s.quadraticCurveTo(.10, .30, .04, .36);   // cuello
  s.lineTo(.10, .42); s.lineTo(.06, .46);   // oreja trasera
  s.lineTo(.00, .44);
  s.quadraticCurveTo(-.10, .46, -.17, .40); // frente
  s.quadraticCurveTo(-.24, .34, -.22, .28); // hocico
  s.lineTo(-.13, .27);
  s.quadraticCurveTo(-.09, .18, -.14, .10); // mandíbula
  s.lineTo(-.17, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: .20, bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: 3, curveSegments: 16 });
  g.center();
  g.scale(escala, escala, escala);
  return g;
}

/** Construye la malla completa de una pieza. */
function crearPieza(tipo, color) {
  const esc = 1.0;
  const mat = new THREE.MeshStandardMaterial({
    color: color === 'w' ? BLANCA : NEGRA,
    roughness: color === 'w' ? .42 : .52,
    metalness: .06,
  });
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Mesh(torno(PERFILES[tipo], esc), mat);
  cuerpo.castShadow = true; cuerpo.receiveShadow = true;
  grupo.add(cuerpo);

  if (tipo === 'r') {   // almenas de la torre
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(.11, .10, .11), mat);
      m.position.set(Math.cos(a) * .22, .74, Math.sin(a) * .22);
      m.rotation.y = -a; m.castShadow = true;
      grupo.add(m);
    }
  }
  if (tipo === 'n') {   // cabeza del caballo
    const h = new THREE.Mesh(cabezaCaballo(esc * 1.32), mat);
    h.position.set(-.02, .56, 0);
    h.castShadow = true;
    grupo.add(h);
  }
  if (tipo === 'b') {   // remate del alfil
    const m = new THREE.Mesh(new THREE.SphereGeometry(.065, 20, 16), mat);
    m.position.y = .885; m.castShadow = true;
    grupo.add(m);
  }
  if (tipo === 'q') {   // corona de la dama
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(.052, 14, 12), mat);
      m.position.set(Math.cos(a) * .175, .935, Math.sin(a) * .175);
      m.castShadow = true;
      grupo.add(m);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 14), mat);
    c.position.y = .955; grupo.add(c);
  }
  if (tipo === 'k') {   // cruz del rey
    const v = new THREE.Mesh(new THREE.BoxGeometry(.055, .22, .055), mat);
    v.position.y = 1.05; v.castShadow = true;
    const h = new THREE.Mesh(new THREE.BoxGeometry(.16, .055, .055), mat);
    h.position.y = 1.09; h.castShadow = true;
    grupo.add(v, h);
  }
  grupo.userData.tipo = tipo;
  grupo.userData.color = color;
  return grupo;
}

const FILAS = ['a','b','c','d','e','f','g','h'];

export class Tablero3D {
  constructor(contenedor, alHacerClic) {
    this.contenedor = contenedor;
    this.alHacerClic = alHacerClic;
    this.orientacion = 'w';       // desde qué lado se mira
    this.piezas = new Map();      // casilla -> Group
    this.resaltes = [];
    this.animando = false;
    this._init();
  }

  _init() {
    const c = this.contenedor;
    this.escena = new THREE.Scene();
    this.escena.background = null;

    this.camara = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.radio = 12.4; this.theta = -Math.PI / 2; this.phi = 0.92;
    this._colocarCamara();

    this.render3d = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.render3d.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.render3d.shadowMap.enabled = true;
    this.render3d.shadowMap.type = THREE.PCFSoftShadowMap;
    c.appendChild(this.render3d.domElement);
    this.render3d.domElement.setAttribute('aria-hidden', 'true');

    // Luces
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x6b5a48, 1.5));
    const sol = new THREE.DirectionalLight(0xfff4e0, 2.2);
    sol.position.set(6, 12, 5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const d = 8;
    Object.assign(sol.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 34 });
    sol.shadow.camera.updateProjectionMatrix();   // sin esto la sombra se recorta
    sol.shadow.bias = -0.0009;
    this.escena.add(sol);
    this.escena.add(new THREE.DirectionalLight(0xcfe0ff, .45).translateX(-7).translateY(6).translateZ(-5));

    this._construirTablero();

    this.raycaster = new THREE.Raycaster();
    this.raton = new THREE.Vector2();
    this._eventos();
    this._bucle();
    this.redimensionar();
  }

  _colocarCamara() {
    this.phi = Math.max(0.18, Math.min(1.5, this.phi));
    this.camara.position.set(
      this.radio * Math.cos(this.phi) * Math.cos(this.theta),
      this.radio * Math.sin(this.phi),
      this.radio * Math.cos(this.phi) * Math.sin(this.theta)
    );
    this.camara.lookAt(0, 0, 0);
  }

  _construirTablero() {
    this.grupoTablero = new THREE.Group();
    this.escena.add(this.grupoTablero);

    // Marco
    const marco = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, .5, 9.4),
      new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: .6 })
    );
    marco.position.y = -.26; marco.receiveShadow = true;
    this.grupoTablero.add(marco);

    // 64 casillas
    this.casillas = {};
    const geo = new THREE.BoxGeometry(1, .12, 1);
    for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
      const clara = (f + r) % 2 === 1;
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color: clara ? CLARO : OSCURO, roughness: .75, metalness: 0,
      }));
      m.position.set(f - 3.5, -.05, 3.5 - r);
      m.receiveShadow = true;
      const nombre = FILAS[f] + (r + 1);
      m.userData.casilla = nombre;
      this.casillas[nombre] = m;
      this.grupoTablero.add(m);
    }
    this._etiquetas();
  }

  /** Coordenadas a11y grabadas en el borde del tablero. */
  _etiquetas() {
    const hacer = (txt) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const x = cv.getContext('2d');
      x.fillStyle = '#e8dcc8'; x.font = 'bold 82px Georgia';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(txt, 64, 68);
      const t = new THREE.CanvasTexture(cv);
      t.anisotropy = 4;
      return new THREE.Mesh(
        new THREE.PlaneGeometry(.5, .5),
        new THREE.MeshBasicMaterial({ map: t, transparent: true })
      );
    };
    this.grupoEtiquetas = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const col = hacer(FILAS[i]); col.rotation.x = -Math.PI / 2;
      col.position.set(i - 3.5, .02, 4.25); this.grupoEtiquetas.add(col);
      const fil = hacer(String(i + 1)); fil.rotation.x = -Math.PI / 2;
      fil.position.set(-4.25, .02, 3.5 - i); this.grupoEtiquetas.add(fil);
    }
    this.grupoTablero.add(this.grupoEtiquetas);
  }

  _pos(casilla) {
    const f = FILAS.indexOf(casilla[0]), r = parseInt(casilla[1], 10) - 1;
    return new THREE.Vector3(f - 3.5, 0.01, 3.5 - r);
  }

  /** Sincroniza las piezas 3D con un tablero de chess.js. */
  sincronizar(board, animarDesde) {
    const deseado = new Map();
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq) deseado.set(sq.square, sq.type + sq.color);
    }
    // Quitar lo que sobra
    for (const [sq, malla] of [...this.piezas]) {
      const clave = malla.userData.tipo + malla.userData.color;
      if (deseado.get(sq) !== clave) {
        this.escena.remove(malla);
        this.piezas.delete(sq);
      }
    }
    // Añadir lo que falta
    for (const [sq, clave] of deseado) {
      if (this.piezas.has(sq)) continue;
      const g = crearPieza(clave[0], clave[1]);
      const p = this._pos(sq);
      g.position.copy(p);
      g.rotation.y = clave[1] === 'w' ? 0 : Math.PI;
      if (animarDesde && animarDesde.to === sq) {
        const o = this._pos(animarDesde.from);
        g.position.copy(o);
        this._animar(g, o, p);
      } else {
        g.scale.setScalar(0.01);
        this._aparecer(g);
      }
      this.escena.add(g);
      this.piezas.set(sq, g);
    }
  }

  _animar(g, desde, hasta) {
    const t0 = performance.now(), dur = 260;
    this.animando = true;
    const paso = () => {
      const t = Math.min(1, (performance.now() - t0) / dur);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      g.position.lerpVectors(desde, hasta, e);
      g.position.y = 0.01 + Math.sin(e * Math.PI) * 0.55;   // arco de salto
      if (t < 1) requestAnimationFrame(paso); else this.animando = false;
    };
    paso();
  }

  _aparecer(g) {
    const t0 = performance.now(), dur = 200;
    const paso = () => {
      const t = Math.min(1, (performance.now() - t0) / dur);
      g.scale.setScalar(t);
      if (t < 1) requestAnimationFrame(paso);
    };
    paso();
  }

  /** Pinta casillas: {casilla, tipo} con tipo 'origen'|'destino'|'captura'|'jaque'|'ultima'. */
  resaltar(lista) {
    for (const m of this.resaltes) this.escena.remove(m);
    this.resaltes = [];
    const COLOR = { origen: 0x3b82f6, destino: 0x22c55e, captura: 0xef4444, jaque: 0xdc2626, ultima: 0xfbbf24 };
    for (const { casilla, tipo } of lista) {
      const p = this._pos(casilla);
      let m;
      if (tipo === 'destino') {
        m = new THREE.Mesh(new THREE.CircleGeometry(.19, 26),
          new THREE.MeshBasicMaterial({ color: COLOR[tipo], transparent: true, opacity: .82 }));
      } else {
        m = new THREE.Mesh(new THREE.PlaneGeometry(.98, .98),
          new THREE.MeshBasicMaterial({ color: COLOR[tipo] || 0xffffff, transparent: true, opacity: tipo === 'ultima' ? .34 : .46 }));
      }
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, .022, p.z);
      this.escena.add(m);
      this.resaltes.push(m);
    }
  }

  girar(color) {
    this.orientacion = color;
    this.theta = color === 'w' ? -Math.PI / 2 : Math.PI / 2;
    this.grupoEtiquetas.rotation.y = color === 'w' ? 0 : Math.PI;
    this._colocarCamara();
  }

  vistaCenital(activa) {
    this.phi = activa ? 1.5 : 0.92;
    this._colocarCamara();
  }

  _eventos() {
    const el = this.render3d.domElement;
    let arrastrando = false, movido = 0, ux = 0, uy = 0;
    el.addEventListener('pointerdown', e => { arrastrando = true; movido = 0; ux = e.clientX; uy = e.clientY; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (!arrastrando) return;
      const dx = e.clientX - ux, dy = e.clientY - uy;
      movido += Math.abs(dx) + Math.abs(dy);
      this.theta -= dx * 0.008;
      this.phi += dy * 0.006;
      ux = e.clientX; uy = e.clientY;
      this._colocarCamara();
    });
    el.addEventListener('pointerup', e => {
      arrastrando = false;
      if (movido < 6) this._clic(e);
    });
    el.addEventListener('wheel', e => {
      e.preventDefault();
      this.radio = Math.max(7, Math.min(20, this.radio + Math.sign(e.deltaY) * 0.7));
      this._colocarCamara();
    }, { passive: false });
    addEventListener('resize', () => this.redimensionar());
  }

  _clic(e) {
    const r = this.render3d.domElement.getBoundingClientRect();
    this.raton.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    this.raton.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    this.raycaster.setFromCamera(this.raton, this.camara);
    // Primero las piezas (para poder pinchar una pieza alta)
    const golpes = this.raycaster.intersectObjects([...this.piezas.values()], true);
    if (golpes.length) {
      for (const [sq, g] of this.piezas) {
        let o = golpes[0].object;
        while (o) { if (o === g) { this.alHacerClic(sq); return; } o = o.parent; }
      }
    }
    const gc = this.raycaster.intersectObjects(Object.values(this.casillas));
    if (gc.length) this.alHacerClic(gc[0].object.userData.casilla);
  }

  redimensionar() {
    const c = this.contenedor;
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
    this.render3d.setSize(w, h, false);
  }

  _bucle() {
    const paso = () => {
      this.render3d.render(this.escena, this.camara);
      requestAnimationFrame(paso);
    };
    paso();
  }
}
