# Entreno Running
Web app (HTML estático) para entrenar la San Silvestre Toledana: cronómetro de intervalos, registro de sesiones y plan.
Datos sincronizados con Supabase (RLS por usuario). Publicada con GitHub Pages.

## Sin conexión
`sw.js` guarda la app y los audios en el móvil. Al publicar cambios, sube `VERSION` en `sw.js`.

## Pruebas
Con Playwright instalado, desde la carpeta del proyecto:

    python3 -m http.server 8765 &
    node tests/smoke-app.js     # sin datos sembrados, sin conexión, cronómetro tras recargar, fusión con la nube
    node tests/smoke-coach.js   # alertas, control del 20 dic, modo carrera, .ics
