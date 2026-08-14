# Publicar Ajedrez 101 en GitHub Pages

Todo el repositorio está listo. Son seis pasos y unos diez minutos.

---

## Paso 0 · Sustituir el marcador de usuario

Tres archivos contienen `ricardojuanmorales` como marcador. Reemplázalo por tu nombre de usuario real de GitHub:

**macOS:**
```bash
cd ajedrez-101
grep -rl 'ricardojuanmorales' . --exclude-dir=node_modules | xargs sed -i '' 's/ricardojuanmorales/tu-usuario-real/g'
```

**Linux:**
```bash
grep -rl 'ricardojuanmorales' . --exclude-dir=node_modules | xargs sed -i 's/ricardojuanmorales/tu-usuario-real/g'
```

Comprueba que no queda ninguno:
```bash
grep -r 'ricardojuanmorales' . --exclude-dir=node_modules   # no debe devolver nada
```

---

## Paso 1 · Comprobar que todo funciona en tu máquina

Hazlo antes de subir nada. Si falla aquí, fallará en el CI.

```bash
npm install
npm test          # 75 pruebas
npm run sitio     # genera dist/
npm run servir    # abre http://localhost:8080
```

Abre el navegador y comprueba lo único que no cubren las pruebas automáticas: **que el tablero 3D se ve bien**. Mueve una pieza, gira el tablero con el ratón, prueba la vista cenital y reta a un maestro.

---

## Paso 2 · Crear el repositorio en GitHub

Ve a **[github.com/new](https://github.com/new)** y rellena:

| Campo | Valor |
|---|---|
| Repository name | `ajedrez-101` |
| Description | `Aprende ajedrez en 10 niveles. Local-first, sin servidor, un solo archivo.` |
| Visibilidad | **Public** ← obligatorio para Pages gratuito |
| Add a README | **NO** marcar |
| Add .gitignore | **NO** marcar |
| Choose a license | **NO** marcar |

Las tres últimas se dejan sin marcar porque ya están en este repositorio; si GitHub las crea, tendrás conflictos en el primer `push`.

---

## Paso 3 · Subir el código

Desde la carpeta del proyecto:

```bash
git init
git branch -M main
git add .
git commit -m "Ajedrez 101 v1.1.0 — MVP con tablero 3D, 96 acertijos, 12 maestros y comentarista"
git remote add origin https://github.com/tu-usuario-real/ajedrez-101.git
git push -u origin main
```

Si te pide contraseña: GitHub ya no acepta la contraseña de la cuenta. Usa un **token de acceso personal** desde *Settings → Developer settings → Personal access tokens → Tokens (classic)*, con permiso `repo`. Pégalo donde pide la contraseña.

---

## Paso 4 · Activar GitHub Pages

En tu repositorio: **Settings → Pages**.

En *Build and deployment* → *Source*, elige **GitHub Actions**.

No elijas «Deploy from a branch». El flujo de trabajo de este repositorio compila desde el código fuente y publica el resultado; si eliges rama, Pages intentará publicar el repositorio tal cual y no funcionará.

---

## Paso 5 · Esperar al despliegue

Ve a la pestaña **Actions**. Verás el flujo «Verificar y publicar» en marcha, con dos trabajos:

1. **Pruebas (75)** — instala, ejecuta las 75 pruebas, compila y comprueba que el artefacto es autocontenido.
2. **Publicar en GitHub Pages** — solo arranca si el anterior está en verde.

Tarda entre uno y dos minutos. Cuando termine, tu app estará en:

```
https://tu-usuario-real.github.io/ajedrez-101/
```

La primera vez GitHub puede tardar un par de minutos más en activar el dominio.

---

## Qué pasa a partir de ahora

Cada vez que hagas `git push` a `main`:

1. Se ejecutan las 75 pruebas.
2. **Si una sola falla, no se publica nada** y el sitio anterior queda intacto.
3. Si todas pasan, se compila y se publica automáticamente.

Es la razón de haber elegido Actions en vez de subir el HTML a mano: **lo publicado siempre corresponde al código, y nunca se publica algo roto.**

---

## Problemas frecuentes

**«El flujo falla en `npm ci`»**
Falta `package-lock.json`. Ejecuta `npm install` en local, y luego `git add package-lock.json && git commit -m "Añadir lockfile" && git push`.

**«Actions no aparece en Settings → Pages»**
El repositorio es privado y tu plan no incluye Pages en privados. Hazlo público, o usa un plan de pago.

**«La página da 404»**
Revisa que en *Settings → Pages* la fuente sea *GitHub Actions*, y que el trabajo «Publicar» haya terminado en verde. La primera activación puede tardar unos minutos.

**«El sitio carga pero el tablero está en blanco»**
El navegador no tiene WebGL disponible. Abre la consola (F12) para confirmarlo. La app sigue siendo jugable escribiendo las jugadas en el panel izquierdo; conviene avisarlo en el README si tu público usa equipos antiguos.

**«Quiero un dominio propio»**
En *Settings → Pages → Custom domain*. Además hay que añadir un archivo `dist/CNAME`: agrégalo al final de `src/construir-sitio.js` con `fs.writeFileSync(path.join(DIST,'CNAME'),'tudominio.com')`.

---

## Siguientes pasos sugeridos

Una vez publicado, lo que más rendimiento da por esfuerzo invertido:

1. **Etiquetar la versión** — `git tag v1.1.0 && git push --tags`, y crear una *Release* en GitHub adjuntando `ajedrez-101.html` para que se pueda descargar suelto.
2. **Añadir capturas al README** — un GIF del tablero 3D convence más que cualquier párrafo.
3. **Activar Discussions** en *Settings → Features*, si vas a compartirlo con otros docentes.
4. **Proteger `main`** en *Settings → Branches*, exigiendo que el CI pase antes de fusionar.

El resto de la hoja de ruta está en [docs/resumen-ejecutivo.md](docs/resumen-ejecutivo.md).
