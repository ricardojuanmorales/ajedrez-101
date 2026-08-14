/**
 * construir-sitio.js — Prepara la carpeta dist/ que se publica en GitHub Pages.
 *
 * Genera:
 *   dist/index.html     la aplicación completa (un solo archivo)
 *   dist/.nojekyll      impide que Pages procese los archivos con Jekyll
 *   dist/manifest.json  metadatos para instalarla como app en el móvil
 *   dist/icono.svg      icono vectorial, sin binarios en el repositorio
 *
 * Uso: node src/construir-sitio.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(SRC, '..');
const DIST = path.join(RAIZ, 'dist');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 1) La aplicación
execFileSync(process.execPath, [path.join(SRC, 'construir.js'), path.join(DIST, 'index.html')], { stdio: 'inherit' });

// 2) Pages no debe pasar el sitio por Jekyll
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

// 3) Icono: un peón en SVG, generado por código (sin binarios en el repo)
const icono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#12100e"/>
  <g fill="#d4a24c">
    <circle cx="256" cy="150" r="58"/>
    <path d="M198 196h116c0 34-22 52-30 74h-56c-8-22-30-40-30-74z"/>
    <path d="M170 400c0-52 38-70 46-104h80c8 34 46 52 46 104z"/>
    <rect x="146" y="400" width="220" height="42" rx="14"/>
  </g>
</svg>`;
fs.writeFileSync(path.join(DIST, 'icono.svg'), icono);

// 4) Manifiesto: permite «Añadir a la pantalla de inicio»
const manifest = {
  name: 'Ajedrez 101 · Taller de ajedrez',
  short_name: 'Ajedrez 101',
  description: 'Aprende ajedrez en 10 niveles. Funciona sin internet.',
  start_url: './index.html',
  scope: './',
  display: 'standalone',
  orientation: 'any',
  background_color: '#12100e',
  theme_color: '#d4a24c',
  lang: 'es',
  icons: [
    { src: './icono.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
  ],
};
fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2));

// 5) Enlazar el manifiesto desde el HTML publicado
const idx = path.join(DIST, 'index.html');
let html = fs.readFileSync(idx, 'utf8');
html = html.replace('</head>',
  `<link rel="manifest" href="./manifest.json">
<link rel="icon" href="./icono.svg" type="image/svg+xml">
<meta name="theme-color" content="#d4a24c">
</head>`);
fs.writeFileSync(idx, html);

const kb = (fs.statSync(idx).size / 1024).toFixed(0);
console.log(`✓ dist/ listo para GitHub Pages — index.html ${kb} KB, manifiesto e icono incluidos`);
