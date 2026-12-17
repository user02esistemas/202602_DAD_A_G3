# Ejecutar PerúNec con Docker

Desde la raíz de `Sistema-PeruNec`, con Docker Desktop iniciado:

```powershell
docker compose up -d --build --wait
docker compose ps
```

| Servicio | Dirección desde Windows |
| --- | --- |
| Sistema interno | http://localhost:5173 |
| Tienda web | http://localhost:5174 |
| Backend Spring Boot | http://localhost:8088 |
| Catálogo público | http://localhost:8088/api/products/public |
| PostgreSQL | `localhost:5433`, base `perunec_db`, usuario `perunec` |

Los dos frontends sirven su propia API a través de Nginx y reenvían REST, WebSocket y archivos a Spring. PostgreSQL usa el volumen `perunec_postgres_data`. En una instalación nueva, Flyway crea el esquema. El backend conserva imágenes y evidencias en `backend/uploads`, que Compose monta desde el proyecto.

## Conectar el APK de Android

El APK de depuración consulta `127.0.0.1:8080` para la API y `localhost:5174` para iniciar sesión con Google en el navegador. Conecta el teléfono por USB con depuración activada y reenvía ambos puertos:

```powershell
adb -d reverse tcp:8080 tcp:8088
adb -d reverse tcp:5174 tcp:5174
```

Para un emulador en ejecución puedes usar:

```powershell
adb -e reverse tcp:8080 tcp:8088
adb -e reverse tcp:5174 tcp:5174
```

Desde el código Flutter también puedes apuntar al host del emulador con `flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8088`. Si ADB está fuera del PATH, usa `platform-tools\adb.exe` de tu SDK de Android.

## Registros y parada

```powershell
docker compose logs -f backend
docker compose down
```

`down` conserva la base de datos en su volumen. Mantén las credenciales de desarrollo en localhost. Puedes cambiar `PERUNEC_DB_PASSWORD` y `PERUNEC_JWT_SECRET` para un entorno nuevo, y configurar `PERUNEC_BREVO_API_KEY` y `PERUNEC_BREVO_SENDER_EMAIL` si necesitas enviar correo. Cambiar la variable de contraseña tras inicializar el volumen requiere actualizar también la contraseña del rol en PostgreSQL.
