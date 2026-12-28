# Actualización Quest — GeoQuest v8, AeroQuest v5, Quest Analytics v2

## 1. Base de datos (Supabase)
La URL y la clave publicable están configuradas. No hay que elegir framework ni conexión de servidor.
Si ya ejecutaste con éxito el SQL y diste acceso a tu usuario administrador, no necesitas repetirlo.
Si todavía no lo hiciste, ejecuta schema.sql completo en SQL Editor (incluye la corrección de AS "day").
Luego crea tu usuario desde Authentication > Users y copia su UUID. Ejecuta:
```sql
INSERT INTO public.quest_admins(user_id) VALUES ('TU-UUID-DE-USUARIO') ON CONFLICT DO NOTHING;
```
Desactiva los nuevos registros públicos en Authentication > Sign In / Providers si no necesitas cuentas de jugadores.

## 2. Publica las dos aplicaciones
Conserva una copia de seguridad de los repositorios actuales.
Descomprime los ZIP de GeoQuest y AeroQuest por separado. Cada ZIP tiene los archivos completos del juego directamente en la raíz, incluido .nojekyll.
En GitHub, sube/reemplaza el contenido de cada repositorio con los archivos de su ZIP, incluidos todos los directorios de imágenes, banderas y audios. No subas el ZIP sin descomprimir ni pongas todos los archivos dentro de una carpeta extra. Mantén GitHub Pages en la rama y carpeta que ya usabas (normalmente main / root).
Si usas Git local, copia los archivos dentro del clon existente (no borres .git), ejecuta git add -A, git commit -m "Idiomas y estadísticas" y git push.
Abre la URL pública habitual, espera a que el caché se actualice y recarga. Si aún ves la versión anterior, cierra todas las pestañas de ese juego, reabre y actualiza.

## 3. Panel de estadísticas
Opción A: publicar el contenido de dashboard/ en un tercer repositorio llamado quest-analytics (GitHub Pages, main / root). Conserva schema.sql y esta guía fuera del repositorio web. La URL y clave ya están configuradas en dashboard/app.js. Abre el panel e inicia sesión con tu correo y contraseña de administrador.
Opción B: si prefieres el panel que ya tenías publicado, conserva el existente y en Conexión configura la URL y clave pública una vez; el panel no cambia su funcionalidad.
La página puede alojarse públicamente, pero los datos requieren un usuario autenticado y autorizado en quest_admins. No incluyas contraseñas ni claves secretas en ningún repositorio.

## 4. Prueba de extremo a extremo
- En cada juego, elige idioma junto al tema. Español es el idioma inicial; inglés e italiano quedan guardados según el navegador.
- En inicio o pie de página, acepta compartir estadísticas anónimas. Es voluntario; no se exige registro, ni se envía el nombre.
- Entra a un juego, contesta correctamente y comete un error. Regresa al menú, espera unos segundos y actualiza el panel.
- Para probar sin Internet, abre el juego por primera vez conectado, espera a que descargue recursos y luego desconecta. Juega y reconecta. Las sesiones pendientes se enviarán automáticamente.
- El tiempo medido es tiempo activo aproximado; excluye períodos de 60 segundos sin interacción y pestañas ocultas. Se cuenta un navegador por aplicación, no personas identificadas. No hay estadísticas retroactivas.
- El panel y las funciones restringidas necesitan validación real en tu proyecto Supabase. Los datos anónimos son métricas orientativas; no constituyen una verificación de identidad.

## Verificación realizada
Sintaxis JavaScript, datos de traducción, presencia de los recursos de precaché y prueba simulada del tracker (consentimiento, cola y sincronización). No se pudo arrancar Chromium en este entorno, por lo que queda pendiente prueba visual y real en Supabase tras publicar.
