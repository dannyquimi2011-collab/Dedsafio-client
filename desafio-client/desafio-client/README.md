# Desafío Client

Servidor + app para compartir tu servidor de Minecraft Bedrock con amigos.
Los jugadores ven la IP, piden entrar y descargan tus addons. Tú apruebas desde Administración.

## 1. Arrancar el servidor (necesita Node 18+)

    ADMIN_PASSWORD=tu_clave node server/server.js

En Windows (PowerShell):

    $env:ADMIN_PASSWORD="tu_clave"; node server/server.js

Abre http://localhost:3000. En **Administración** entra con tu contraseña.
Los datos y los addons subidos se guardan en `server/data/`.

## 2. Que tus amigos lleguen al servidor

- En casa: abre el puerto 3000 (TCP) en tu router hacia tu PC y comparte `http://TU_IP_PUBLICA:3000`.
- Mejor: súbelo a un hosting con Node (Render, Railway, Fly...). Arranque: `node server/server.js`, variable `ADMIN_PASSWORD`. Usa un disco persistente y apunta `DATA_DIR` a él, o perderás los datos al reiniciar.
- Con HTTPS (hosting) la contraseña de administrador viaja cifrada. Con http:// plano, no.

## 3. Generar el APK

**Opción A, sin instalar nada (GitHub):**
1. Sube esta carpeta a un repositorio de GitHub (rama `main`).
2. Entra en la pestaña **Actions** → **Generar APK** → **Run workflow**.
3. Cuando termine (unos minutos), descarga `desafio-client-apk` y dentro tienes `app-debug.apk`.

**Opción B, en tu computadora** (Node y Android Studio):

    npm install
    npx cap add android
    npm run android

En Android Studio: Build → Build Bundle(s) / APK(s) → Build APK(s).
El `.apk` queda en `android/app/build/outputs/apk/debug/`.

El icono (rueda de colores) está en `icons/` y se aplica solo con `npm run android` o con el workflow.
Para compartir el APK, tus amigos tendrán que permitir "instalar apps de origen desconocido".
Al abrir la app por primera vez pide la dirección del servidor (por ejemplo `https://mi-servidor.onrender.com`).

## Ícono

El ícono sale de una imagen de 32x32, así que se ve algo borroso. Si tienes la rueda de colores en mayor resolución, pásala y se regenera.

## Seguridad

- La contraseña de administrador se manda en cada acción de admin. Usa una larga y HTTPS.
- Solo se aceptan archivos `.mcaddon` y `.mcpack` (máx. 300 MB).
