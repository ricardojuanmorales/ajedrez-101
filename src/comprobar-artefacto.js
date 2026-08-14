/**
 * comprobar-artefacto.js — Última barrera antes de publicar.
 *
 * Verifica que el HTML compilado es de verdad autocontenido: si se cuela una
 * referencia externa (un CDN, una fuente de Google), la app dejaría de funcionar
 * sin internet y se rompería la promesa local-first sin que nadie se entere.
 *
 * Uso: node src/comprobar-artefacto.js [ruta]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ruta = process.argv[2] || path.join(SRC, '..', 'ajedrez-101.html');

if (!fs.existsSync(ruta)) {
  console.error(`No encuentro ${ruta}. Ejecuta antes:  npm run build`);
  process.exit(1);
}
const h = fs.readFileSync(ruta, 'utf8');
const banco = JSON.parse(fs.readFileSync(path.join(SRC, 'banco-acertijos.json'), 'utf8'));

let fallos = 0;
const chk = (nombre, cond) => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + nombre);
  if (!cond) fallos++;
};

console.log('\n── Artefacto: ' + path.relative(process.cwd(), ruta));
chk('no quedan marcadores sin sustituir', !h.includes('__CSS__') && !h.includes('__JS__'));
chk('sin src/href a http(s) externos', !/(src|href)\s*=\s*["']https?:/i.test(h));
chk('sin @import ni url() remotos en el CSS', !/@import\s+url\(["']?https?:/i.test(h) && !/url\(["']?https?:\/\//i.test(h));
chk('sin fetch() ni XMLHttpRequest a la red', !/fetch\(["'`]https?:/i.test(h) && !/XMLHttpRequest/.test(h));
chk('sin imports de módulos sin resolver', !/from\s*["'](three|chess\.js)["']/.test(h));
chk('three.js incrustado', h.includes('LatheGeometry'));
chk('los 30 principios incrustados',
  h.includes('Abre el partido con un pe') && h.includes('Bloquea los peones adelantados'));
chk(`los ${banco.length} acertijos incrustados`, h.includes(banco[0].fen) && h.includes(banco[banco.length - 1].fen));
chk('los 12 maestros incrustados',
  ['Morphy','Steinitz','Capablanca','Alekhine','Botvinnik','Tal','Petrosi','Fischer','Karpov','Kasparov','Polg','Carlsen']
    .every(m => h.includes(m)));
chk('el comentarista está presente', h.includes('btn-comentarista') && h.includes('id="comentarios"'));
chk('idioma y título correctos', h.includes('lang="es"') && h.includes('Ajedrez 101'));
chk('región aria-live para lectores de pantalla', h.includes('aria-live="polite"'));
chk('enlace de salto al contenido', h.includes('class="saltar"'));
chk('tamaño razonable (< 1,5 MB)', h.length < 1_500_000);

console.log(`\n  ${(h.length / 1024).toFixed(0)} KB · ${fallos} fallos\n`);
process.exit(fallos ? 1 : 0);
