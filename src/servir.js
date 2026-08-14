/**
 * servir.js — Servidor estático mínimo para ver dist/ en local antes de publicar.
 * Sin dependencias: solo el módulo http de Node.
 *   npm run sitio && npm run servir   →  http://localhost:8080
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PUERTO = process.env.PORT || 8080;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };

if (!fs.existsSync(DIST)) {
  console.error('No existe dist/. Ejecuta antes:  npm run sitio');
  process.exit(1);
}

http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(DIST, rel === '/' ? 'index.html' : rel);
  if (!f.startsWith(DIST)) { res.writeHead(403).end('Prohibido'); return; }   // sin escapes de directorio
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(PUERTO, () => console.log(`Ajedrez 101 en  http://localhost:${PUERTO}`));
