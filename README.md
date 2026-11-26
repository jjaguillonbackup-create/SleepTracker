# Sueño: registro de sueño con alarma progresiva

App Android (Capacitor) con análisis local: horas recomendadas, promedios, deuda de sueño, tendencia y regularidad.
Sin servidores ni micrófono. Tú registras cuándo te acuestas y cuándo despiertas.

## Primera vez (una sola vez)

1. Crea un repositorio en GitHub (puede ser privado) y sube todo el contenido de esta carpeta a la rama `main`.
2. **Crea tu llave de firma** (en una computadora con Java). Sin ella, cada APK tendrá otra firma y no se podrá instalar encima del anterior:
   ```
   keytool -genkeypair -v -keystore sueno.jks -alias sueno -keyalg RSA -keysize 2048 -validity 10000
   ```
   Guarda `sueno.jks` y las contraseñas en un lugar seguro. Si los pierdes, no podrás actualizar la app.
3. Conviértela a texto y guárdala como secretos en GitHub (Settings > Secrets and variables > Actions):
   - Linux/Mac: `base64 -w0 sueno.jks` (en Mac: `base64 -i sueno.jks`). Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("sueno.jks"))`
   - Secretos: `KEYSTORE_BASE64` (ese texto), `KEYSTORE_PASSWORD`, `KEY_ALIAS` (`sueno`), `KEY_PASSWORD`.
4. En la pestaña **Actions** se ejecuta *Build APK*. Al terminar, descarga `sueno-apk` (artefacto) y abre el `sueno.apk` en tu teléfono (permite instalar apps de origen desconocido).

## Publicar una actualización

1. Cambia lo que quieras y sube a `main`: GitHub genera un APK nuevo con versión mayor (usa el número de ejecución).
2. Para dejar el APK en *Releases*: `git tag v1.1.0 && git push --tags`.
3. Instala el APK nuevo encima: tus datos se conservan porque la firma es la misma.

## Primer uso de las alarmas

Pestaña **Alarmas** > Permisos: permitir notificaciones, alarmas exactas y quitar el ahorro de batería. Usa "Probar alarma en 5 s" con la pantalla bloqueada.
El volumen sigue al volumen de alarma del teléfono.

## Cómo está organizado

```
www/                     app web (se empaqueta dentro del APK)
  js/store.js            datos, versión de esquema y migraciones
  js/core.js             cálculos (recomendación, promedios) y utilidades
  js/features/*.js       una pestaña o función por archivo
  js/alarm-sync.js       deja las alarmas nativas iguales a los ajustes
native/java/             código Android: alarma, servicio de sonido, notificaciones
native/raw/              sonidos (se generan con scripts/make-sounds.py)
scripts/patch-android.js permisos, firma y versión en el proyecto Android
.github/workflows/       compilación del APK
```

## Agregar una función nueva

1. Crea `www/js/features/mi-funcion.js`:
   ```js
   export default {
     id: 'mi', icon: '💧', label: 'Mi función', order: 6,
     render(ctx) { return '<section class="card">Hola</section>'; },
     actions: { hacer(ctx, el) { ctx.render(); } },   // en HTML: data-act="mi.hacer"
     insights(ctx) { return ['Texto que aparece en Análisis']; }   // opcional
   };
   ```
2. Impórtala en `www/js/features/index.js`.
3. Ajustes nuevos: agrégalos a `defaults()` en `store.js` y usa inputs con `data-chg="core.set" data-k="ruta.del.ajuste"` (se guardan solos).
4. Si cambias la forma de los datos guardados: sube `SCHEMA` y agrega su migración en `store.js`, para no perder historial.
5. Alarmas o notificaciones nuevas: llama a `native.call('schedule', {...})` con un `id` distinto (ver `alarm-sync.js`).

Ideas fáciles de agregar: recordatorio de última cafeína, notas por noche, metas semanales, exportar a CSV.

## Notas

- Los datos viven en el almacenamiento de la app; el respaldo automático de Android puede restaurarlos, pero conviene exportar de vez en cuando (Ajustes > Exportar).
- Para Google Play (cuenta personal): prueba cerrada con 12 testers por 14 días. Allí conviene declarar el permiso `USE_EXACT_ALARM` (apps de alarma) en lugar de `SCHEDULE_EXACT_ALARM`.
- Versiones fijadas: Capacitor 6, Node 20, Java 17. Actualizarlas es un cambio en `package.json` y el workflow.
