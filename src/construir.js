/**
 * construir.js — Ensambla Ajedrez 101 en UN SOLO archivo HTML autocontenido.
 * No queda ninguna dependencia externa: three.js, chess.js, el banco de acertijos,
 * el CSS y todo el código de la app quedan incrustados. Doble clic y funciona offline.
 *
 *   npm i three chess.js esbuild
 *   node construir.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const SRC = path.dirname(fileURLToPath(import.meta.url));
// Permite elegir el destino: `node src/construir.js dist/index.html`
const SALIDA = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(SRC, '..', 'ajedrez-101.html');

export default (async () => {
  fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
  // 1) Bundle de todo el JavaScript (app + three.js + chess.js + banco JSON)
  const punto = path.join(SRC, '.entrada.js');
  fs.writeFileSync(punto, `import { iniciar } from './app.js';\niniciar();\n`);

  const r = await esbuild.build({
    entryPoints: [punto],
    bundle: true,
    format: 'esm',
    target: ['es2020'],
    minify: true,
    write: false,
    loader: { '.json': 'json' },
    legalComments: 'none',
    logLevel: 'warning',
  });
  fs.unlinkSync(punto);
  const js = r.outputFiles[0].text;

  // 2) CSS
  const css = fs.readFileSync(path.join(SRC, 'estilos.css'), 'utf8');

  // 3) Inyección en la plantilla
  let html = fs.readFileSync(path.join(SRC, 'plantilla.html'), 'utf8');
  html = html.replace('/*__CSS__*/', () => css)
             .replace('/*__JS__*/', () => js);

  fs.writeFileSync(SALIDA, html);

  const banco = JSON.parse(fs.readFileSync(path.join(SRC, 'banco-acertijos.json'), 'utf8'));
  console.log(`✓ ${path.relative(process.cwd(), SALIDA)}  ${(fs.statSync(SALIDA).size / 1024).toFixed(0)} KB`);
  console.log(`  ${banco.length} acertijos verificados · sin dependencias externas`);
})();
