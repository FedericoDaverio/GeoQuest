# 🌍 GeoQuest — El mundo es tu tablero

Juego educativo de geografía en español. Funciona íntegramente en el navegador: no necesita una base de datos, un servidor de aplicaciones, una cuenta de usuario externa ni claves API.

## Juegos

- **Banderas:** reconoce el país de cada bandera y coloréalo en el mapa.
- **Capitales:** relaciona países y capitales.
- **Encuentra el país:** localiza el país en el mapa político; los errores incluyen una pista en kilómetros aproximados entre puntos representativos de los países (no distancia entre fronteras).
- **Idiomas:** escucha una de las 50 frases en diez idiomas, identifica el idioma y selecciona un país donde se emplea. Esta primera selección comprende 113 países.

Los primeros tres juegos incluyen 195 países (193 miembros de la ONU y dos observadores). El mapa tiene límites políticos orientativos. El progreso y errores por continente se guardan localmente según el nombre del jugador. El botón con luna/sol cambia entre tema claro y oscuro; la elección queda guardada en ese navegador.

## Publicar en GitHub Pages (sin programación)

1. Descomprime el ZIP en tu computadora. Dentro de la carpeta GeoQuest están `index.html`, `app.js`, `style.css` y las carpetas `audio`, `flags`, `tools` y `licenses`.
2. Instala [GitHub Desktop](https://desktop.github.com/) y entra en tu cuenta de GitHub.
3. En GitHub Desktop selecciona **File → New repository**. Nombre: `GeoQuest`. Elige una ubicación local. No selecciones una licencia adicional sin decidir primero qué permisos quieres otorgar sobre tu código. Crea el repositorio.
4. Con **Repository → Show in Explorer** abre la carpeta del repositorio nuevo. Copia **todo el contenido de la carpeta GeoQuest descomprimida** a ese repositorio, directamente en su raíz (incluidos los archivos ocultos `.nojekyll` y `.gitignore`). No copies una carpeta GeoQuest dentro de otra carpeta GeoQuest.
5. En GitHub Desktop, en **Changes**, escribe el mensaje `Initial release: GeoQuest v6`, haz **Commit to main**, luego **Publish repository**. Desmarca **Keep this code private** si eliges GitHub Pages con GitHub Free y aceptas que tanto el código como el juego sean públicos.
6. En github.com abre el repositorio. Entra en **Settings → Pages**. En **Build and deployment** selecciona **Deploy from a branch**, la rama **main** y la carpeta **/ (root)**. Haz clic en **Save**.
7. Tras la publicación, en Pages aparecerá **Visit site**. Normalmente la dirección será `https://TU-USUARIO.github.io/GeoQuest/` (depende de los nombres exactos de tu cuenta y repo).

Documentación: [Configurar GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Alternativa: comandos de Git

Crea primero un repositorio vacío en GitHub (sin README, licencia ni .gitignore). Abre una terminal dentro de la carpeta descomprimida. Sustituye TU-USUARIO por tu usuario real:

```bash
git init -b main
git add .
git commit -m "Initial release: GeoQuest v6"
git remote add origin https://github.com/TU-USUARIO/GeoQuest.git
git push -u origin main
```

Configura Pages como se indica arriba. Para publicar actualizaciones: modifica los archivos, haz un nuevo commit y push. No necesitas Node.js, npm ni ejecutar una compilación para jugar o publicar.

## Jugar sin conexión e instalar la app

**Desde GitHub Pages:** conecta el dispositivo a Internet y abre la página una vez. Espera a que se carguen los mapas, banderas y diez archivos de audio. Cuando termine la instalación de recursos el indicador de conexión mostrará, al pasar el cursor, que los recursos están descargados. En Chrome o Edge busca en el menú la opción de instalar el sitio como aplicación; en Safari para iOS usa Compartir → Añadir a pantalla de inicio. Después de la primera descarga completa puedes abrir la app sin conexión. Compruébalo desconectando Internet y recargando.

Si el dispositivo borra datos del sitio o la caché, deberás descargar de nuevo los recursos. El modo incógnito y algunos navegadores pueden restringir el almacenamiento o la instalación.

**Desde la carpeta descargada:** puedes abrir `index.html` directamente en el navegador sin Internet; incluye todos los recursos. En una URL `file://`, la instalación PWA no está disponible y la persistencia depende del navegador. Para probar todas las funciones PWA localmente, si tienes Python instalado, abre una terminal en la carpeta GeoQuest y ejecuta `python -m http.server 8000`; abre `http://localhost:8000/`. Mantén la consola abierta durante la prueba.

**Privacidad y progreso:** no hay registro de cuentas. El nombre y el progreso se guardan en el navegador. Si la opción de estadísticas está activada, se envían a Supabase resúmenes de juego con el nombre o apodo elegido (sin correo). El progreso del dominio anterior de GeoQuest no pasa automáticamente a GitHub Pages, y tampoco se sincroniza entre dispositivos. El repositorio público no contiene tu nombre ni tus partidas.

## Estructura del proyecto

| Archivo | Función |
|---|---|
| `index.html` | Estructura de la interfaz |
| `style.css` | Estilos, temas claro y oscuro, interfaz adaptable |
| `app.js` | Lógica de los cuatro juegos y almacenamiento local |
| `map-data.js` | Países y geometrías precalculadas en tres niveles de detalle |
| `d3.min.js` | Biblioteca cartográfica local |
| `language-data.js` | Idiomas, países y frases |
| `audio-index.js` y `audio/` | Audio y segmentos de las frases |
| `flags/` | Banderas en formato SVG |
| `manifest.webmanifest`, `sw.js`, `icon*.png` | Instalación y caché para jugar offline |
| `tools/data.js`, `tools/generate-map.cjs` | Datos geográficos de origen y script opcional de regeneración |

No es necesario ejecutar el generador para publicar. Para regenerar `map-data.js` tras modificar las geometrías, ejecuta `node tools/generate-map.cjs` con Node.js instalado. Si cambias el paquete de recursos, actualiza la lista FILES y la versión de caché en `sw.js` y los parámetros de versión asociados en `index.html`.

## Créditos y licencias de terceros

Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). No se ha añadido una licencia general de código para GeoQuest: corresponde al propietario decidir si quiere autorizar a otros a modificar y redistribuir sus contribuciones. Las licencias de los recursos de terceros se aplican independientemente de la elección del propietario.


## Actualización: idiomas y estadísticas
Selector Español (predeterminado), English e Italiano junto al tema. Las traducciones funcionan sin conexión. El progreso previo del navegador se conserva. Estadísticas opcionales mediante Supabase ya configurado; por defecto se comparten datos de juego con el nombre o apodo elegido, con exclusión desde el inicio; se conserva la preferencia anterior. Configura requireOptIn: true si necesitas aceptación expresa. No se envían correos. Puedes desactivar la casilla para no compartir nombres ni estadísticas.
