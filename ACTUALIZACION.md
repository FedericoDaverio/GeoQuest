# GeoQuest v10 — actualización de nombres
 
Requisito: tener instalada la versión v9. Si aún no lo hiciste, aplica su ZIP UPDATE anterior (contiene todos los cambios desde la versión original).
 
1. Ejecuta primero la migración migration-quest-v3.sql en el SQL Editor del proyecto Supabase existente. No borres las tablas ni repitas la instalación inicial si ya funciona.
2. Descomprime este ZIP y sube todos sus archivos directamente a la raíz del repositorio donde está index.html. Reemplaza los que existan. No elimines carpetas, archivos de banderas, mapas, audios, modelos, logos, fotos, licencias o recursos anteriores.
3. Commit changes. Espera GitHub Pages y vuelve a abrir el juego; si aparece la versión anterior, cierra todas las pestañas del juego y recarga. No borres los datos del sitio porque perderías el progreso local.
4. Actualiza el panel Quest Analytics con el ZIP v3. Prueba inicio, nombre o apodo, tres idiomas, modo claro/oscuro, jugar con y sin compartir, sincronización al volver online y consulta por nombre en el panel.
 
Privacidad: casilla solo en inicio, marcada por defecto salvo preferencia previa de exclusión o señales de privacidad del navegador. Se comunica el nombre/apodo antes de jugar; puedes usar un alias. Si para tu público corresponde consentimiento explícito, cambia requireOptIn a true en quest-config.js ANTES de publicar y solicita la autorización necesaria; la casilla quedará desmarcada hasta una elección afirmativa para la recopilación con nombre. La preferencia anterior de exclusión se mantiene.
 
Al desmarcar, se detiene la recopilación, se intenta cancelar el envío en curso y se borran la cola y los identificadores locales de estadísticas (no tu progreso). Los datos ya recibidos no se eliminan automáticamente. No se solicita correo ni contraseña al jugador.
 
Los nombres se guardan por sesión, los IDs por perfil y aplicación/navegador. El ID anterior se conserva para el último perfil local conocido cuando es posible. Las personas que usan el mismo apodo en el mismo navegador y juego comparten el perfil local; es un alias declarado, no una identidad verificada. Los registros anteriores no reciben nombres retroactivamente.
 
Verificado: sintaxis JavaScript, lógica de envío/elección/cola simuladas, recursos caché, traducciones e integridad del ZIP. Falta prueba de la interfaz y conexión real a Supabase tras aplicar la migración.
