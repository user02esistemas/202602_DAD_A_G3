# Evidencias del informe final — Sistema PeruNec

Auditoría realizada el 17 de diciembre de 2026 en `C:\Sistema-PeruNec`. Este documento diferencia la inspección del repositorio de las ejecuciones efectivas. No se eliminaron ni alteraron datos deliberadamente.

## Componentes y arranque

Compose declara PostgreSQL (`db`), Spring Boot (`backend`), sistema interno (`sistema-interno`) y tienda (`ecommerce`). Para el alcance del informe, la tienda no reemplaza el sistema interno; Flutter es el cliente móvil del mismo backend. Compose solo levanta las dos aplicaciones web, no un servicio Flutter.

Desde PowerShell, raíz del repositorio:

```powershell
docker compose up -d --build --wait
docker compose ps
docker compose logs --tail 100 db backend sistema-interno ecommerce
```

Direcciones: sistema interno `http://localhost:5173`, API `http://localhost:8088`, PostgreSQL `localhost:5433`. La tienda adicional es `http://localhost:5174`.

Ejecución local del sistema interno (backend y PostgreSQL deben estar disponibles; ejecutar en terminales separadas):

```powershell
cd C:\Sistema-PeruNec\backend
 .\mvnw.cmd spring-boot:run
```

```powershell
cd C:\Sistema-PeruNec\frontend-sistemainterno
$env:VITE_API_URL = "http://localhost:8080"
npm.cmd ci
npm.cmd run dev
```

Abrir `http://localhost:5173`. Para desarrollo Android, iniciar emulador o conectar dispositivo con depuración USB:

```powershell
cd C:\Sistema-PeruNec\frontend-mobile
flutter pub get
flutter devices
adb -s ID_DEL_DISPOSITIVO reverse tcp:8080 tcp:8080
flutter run -d ID_DEL_DISPOSITIVO
```

En emulador Android sin ADB reverse, usar `flutter run -d ID_DEL_EMULADOR --dart-define=API_BASE_URL=http://10.0.2.2:8080`. Con Compose, el API host es `8088`: `flutter run -d ID_DEL_DISPOSITIVO --dart-define=API_BASE_URL=http://10.0.2.2:8088` (emulador) o configurar el host LAN accesible desde el teléfono. Ver `frontend-mobile/README.md` y `docs/DOCKER.md` para autenticación Google y túneles.

## Verificaciones ejecutadas en esta auditoría

| Revisión/comando | Resultado real |
|---|---|
| `docker compose ps -a` | No se pudo consultar: Docker CLI no pudo leer `C:\Users\braya\.docker\config.json` y no tuvo acceso al pipe `docker_engine`. Estado de servicios: **no verificado**. |
| `docker compose config --quiet` | No se pudo completar por la misma restricción local de Docker. |
| Git: `git status --short --branch` | Rama `main`, inicialmente limpia y alineada con `origin/main`. |
| Git: `git branch -a` | Solo `main`, `origin/main` y `origin/HEAD`; no aparecen ramas de trabajo adicionales. |
| Git: `git log --oneline --decorate -12` | Historial local disponible, último commit `269816d` (“Actualiza PeruNec con app movil, inventario por serie y Docker”). |
| `git remote -v` | Remoto configurado `origin` apunta a `https://github.com/DESTR0CK/Sistema-PeruNec.git`; no se consultaron Issues/PR remotos. |
| Migraciones | Se contaron 37 archivos SQL bajo `backend/src/main/resources/db/migration` (versionadas V1–V37). |
| Tests backend | Hay tres clases previas: `BackendApplicationTests`, `ProductUnitSerialFlowTest`, `ReceiptPdfServiceTest`; se agregó una clase para autorización. Maven no se ejecutó en esta auditoría porque el contexto Spring integra PostgreSQL y no se pudo demostrar que su datasource estuviera aislado. |
| Tests Flutter | El manifiesto declara `flutter_test`; no se pudo registrar una ejecución actual de Flutter en este entorno. La ejecución indicada en la documentación previa no cuenta como resultado de esta auditoría. |

Actualización posterior: con permiso para el daemon, `docker compose ps -a` confirmó los cuatro servicios solicitados activos: `db` y `backend` healthy, `sistema-interno` y `ecommerce` Up. `pg_isready` aceptó conexiones y el endpoint público de catálogo devolvió 200. Las rutas web 5173 y 5174 y los endpoints `/api/products/public`, `/api/categories`, `/api/brands` y `/api/public/carousel` respondieron 200. `flyway_schema_history` contiene 37/37 `success=true`, versiones 1 a 37. El esquema quedó exportado en `docs/esquema-perunec-2026-12-17.sql` (PostgreSQL 18.7; 1,309 líneas). La base activa recién migrada tiene cero ventas, productos, pedidos y reclamos.

Tests backend en base aislada `perunec_test_audit`: Maven terminó `BUILD SUCCESS`: 13 tests, 0 failures, 0 errors, 0 skipped. Las cuatro clases fueron autorización (5), contexto (1), flujo de series (5) y boleta PDF/permisos (2). Esta base pasó V1–V37 y quedó sin productos ni ventas al cierre. Los tests de autorización verifican 403 a roles sin permiso, catálogo público 200 y validación de usuario 400. El primer intento de aserciones falló por interpretar 403 como 401 y tratar GET `/api/products` (público) como privado; se corrigió el test sin cerrar el catálogo público.

Flutter: `flutter analyze` y `flutter test` quedaron bloqueados sin salida (más de un minuto cada intento, tanto normal como elevado) y se interrumpieron. No hay resultados que afirmar. Se requiere reparar/verificar la instalación o el bloqueo del SDK local `C:\src\flutter`.

Respuestas HTTP medidas en el backend activo: GET catálogo 200; login con `{}` 400; GET anónimo `/api/users` 403 y `/api/dashboard` 403. La app recibe servicio público. La configuración Spring no tiene entry point de autenticación y por eso el código real para anónimo es 403 (la evidencia solicitada de 401 no se obtiene sin cambiar configuración). Login con la contraseña histórica de migración contra `admin@store.com` y `repartidor@store.com` devolvió 400; no se probaron otras claves ni se cambió la base. JWT/rol no pudieron medirse con una cuenta de prueba válida en el backend activo.

## Cambios de autorización y pruebas añadidas

Se añadió autorización de método a endpoints administrativos y operativos: usuarios, roles, dashboard, carrusel administrativo, catálogo de inventario y escritura de productos/categorías/marcas, proveedores, órdenes de proveedor, ventas, reclamos, pedidos internos y envíos. Se conservan las rutas públicas de catálogo, acceso del cliente a carrito/cuenta/pedidos propios, y se permite que `CAJERO` liste productos/categorías/marcas para operar. `ALMACENERO` conserva proveedores y compras. Envíos limita cada operación según rol. Las reglas exactas están en `@PreAuthorize` en los controladores Java.

Se agregó `backend/src/test/java/com/perunec/backend/AdministrativeAuthorizationTest.java` para cubrir 401 anónimo y 403 cliente/cajero en rutas administrativas. Son pruebas escritas, aún no resultados ejecutados. Hace falta complementar la matriz por cada operación y comprobar las rutas del sistema interno y móvil contra un backend de integración aislado.

Comando previsto en entorno seguro: crear una base PostgreSQL temporal separada (contenedor/puerto/volumen efímeros), comprobar que `SPRING_DATASOURCE_URL` apunta a esa base y ejecutar desde `backend` `./mvnw.cmd test`; borrar únicamente el contenedor y volumen temporales creados para la prueba. No apuntar las pruebas a `perunec_db` de desarrollo.

## Postman: solicitudes de evidencia

Crear variables `baseUrl` (`http://localhost:8088` en Compose), `adminToken`, `clientToken`, `cashierToken` y `productId`. No guardar tokens reales en el repositorio o capturas públicas.

1. `POST {{baseUrl}}/api/auth/login`, JSON `{"email":"<usuario>ir","password":"<contraseña>"}`. Esperado: 200 y JWT. El token de roles se obtiene iniciando sesión con cuentas de prueba existentes; no crear ni cambiar usuarios de datos reales para la evidencia.
2. `GET {{baseUrl}}/api/products/public`, sin token: esperado 200 (catálogo público).
3. `GET {{baseUrl}}/api/users`, sin token: esperado 401.
4. `GET {{baseUrl}}/api/users`, Bearer `clientToken`: esperado 403.
5. `GET {{baseUrl}}/api/users`, Bearer `adminToken`: esperado 200 si la base de prueba contiene usuarios.
6. `POST {{baseUrl}}/api/auth/login` con JSON inválido `{}`: esperado 400 por validación del DTO; confirmar cuerpo de error del backend.
7. `POST {{baseUrl}}/api/products` como administrador, `multipart/form-data`, parte `data` con JSON válido y campos mínimos requeridos, parte `image` opcional: esperado 200 en éxito. Para evitar escritura de evidencia en datos existentes, realizar esta solicitud solo en una base desechable y usar un producto de prueba.

Exportar la colección como `docs/postman-perunec-evidencias.json` al terminar de ajustar credenciales de prueba y los campos obligatorios del DTO. Los códigos anteriores describen los casos esperados por las reglas y el contrato, no respuestas HTTP observadas durante esta auditoría. 400 de validación y 200 CRUD deben capturarse en ambiente aislado.

## Esquema físico PostgreSQL

La carpeta `backend/src/main/resources/db/migration/` contiene V1–V37. Para extraer el esquema de una instancia ya migrada sin cambiar datos:

```powershell
pg_dump --host localhost --port 5433 --username perunec --dbname perunec_db --schema-only --no-owner --no-privileges --file docs/esquema-perunec.sql
```

Inspeccionar `flyway_schema_history` para confirmar 37 migraciones exitosas. No se generó un dump físico aquí: Docker/PostgreSQL no estuvo accesible, por lo que no se atribuye como esquema actual el archivo heredado `perunec_db.sql`.

## Ocho KPI

No se encontró en el repositorio una lista identificada como “ocho KPI del informe” ni se dieron sus fórmulas. `DashboardService`/`DashboardResponseDto` y la pantalla administrativa contienen indicadores del sistema, pero no se debe asumir que corresponden a la definición académica del informe. Sin esas ocho definiciones y una base de pruebas disponible no es correcto inventar consultas ni resultados.

Pendiente: incorporar nombre, fórmula, periodo, tablas/campos y criterio de inclusión para cada KPI; ejecutar cada consulta `SELECT` en una copia/fixture de prueba; guardar SQL y salida con marca de tiempo en `docs/kpi/`. Los resultados deben etiquetarse como datos de prueba.

Actualización: se concretaron consultas para K1–K7 en `docs/kpi-perunec.sql` utilizando tablas reales. En la base activa todos los denominadores consultados fueron cero; los siete valores son `N/D` (K1–K2 sin ventas, K3–K4 sin envíos entregados, K5 sin productos activos, K6 sin unidades vendidas y K7 sin ventas). K3/K4 usan el primer `shipment_events.created_at` con estado `ENTREGADO` como finalización observada, porque `envios.updated_at` también cambia con otras operaciones y no existe columna `delivered_at`. K3 compara ese instante con `sales.estimated_delivery`; pedidos sin estimación no cuentan para puntualidad. K6 toma `product_units` enlazadas por `sale_item_id` y estado `VENDIDO`, dividido entre cantidades de `sale_items` de ventas no canceladas.

K8: no hay tabla de monitoreo; solo se dispone de sondeos de esta ejecución puntual y healthcheck HTTP. No se reporta porcentaje de periodo histórico. El estado del endpoint de catálogo fue 200 en el sondeo capturado; para un uptime académico hace falta fijar periodo y frecuencia y persistir checks durante ese periodo.

## Git, Issues y Pull Requests

La copia local muestra únicamente `main` y commits locales hasta `269816d`; remoto `origin` existe. Issues y Pull Requests no se consultaron porque no hay sesión/API GitHub verificada en este entorno. Revisión local reproducible: `git log --oneline --decorate --all`, `git branch -a`, `git status --short`. Revisión remota pendiente: `gh issue list --repo DESTR0CK/Sistema-PeruNec --state all` y `gh pr list --repo DESTR0CK/Sistema-PeruNec --state all` con GitHub CLI autenticado.

## Preparación para nube y CI/CD

Compose ya parametriza `PERUNEC_DB_PASSWORD`, `PERUNEC_JWT_SECRET` y credenciales opcionales de Brevo, pero tiene valores por defecto de desarrollo y expone HTTP solo en localhost. No desplegar esa configuración como está. Para nube:

- PostgreSQL administrado privado, TLS en la conexión, backups y credenciales de mínimo privilegio; no publicar el puerto DB.
- Secret manager para DB, JWT (secreto aleatorio robusto), Brevo y OAuth; eliminar defaults inseguros en producción y fallar al arrancar si faltan secretos.
- Reverse proxy/ingress con certificados automáticos HTTPS para sistema interno y API. Permitir solo orígenes HTTPS reales en CORS; configurar también el origen WebSocket y `API_BASE_URL` Flutter.
- Almacenamiento persistente de imágenes/evidencias (objeto compatible S3) y restauración probada; no depender del filesystem efímero del contenedor.
- Pipeline recomendado: checkout, JDK 21 + `./mvnw -B verify` contra PostgreSQL de servicio temporal, Flutter `flutter analyze` y `flutter test`, Node 24 `npm ci`, lint/build de ambos clientes, análisis de dependencias/secretos, publicar imágenes con tag de commit y desplegar primero a staging con migraciones Flyway y smoke checks. Mantener aprobación de release productivo y rollback documentado.

No se creó pipeline ejecutable porque no se conoce el proveedor cloud ni el gestor de secretos/registry del curso; elegirlos sin ese dato produciría configuración no desplegable.

## Capturas manuales recomendadas

1. Docker Desktop/terminal: `docker compose ps` con los cuatro servicios sanos y log de backend con Flyway V1–V37.
2. Web interna: login y panel principal; capturar vistas permitidas para cada rol (administrador, cajero, almacenero, repartidor).
3. Operaciones: alta/edición de producto y unidad serial, venta de caja, compra/recepción, pedido y despacho con estado/evidencia; usar únicamente datos de demo.
4. Flutter: catálogo y búsqueda, detalle, carrito, login, checkout de demostración, perfil/historial; mostrar que la operación aparece en el mismo backend.
5. Postman: login JWT, GET público 200, validación 400, solicitud sin JWT 401, usuario sin privilegio 403 y CRUD permitido 200; ocultar contraseñas y JWT en capturas.
6. SQL: salida de `flyway_schema_history`, exportación de esquema y cada KPI junto a la marca “datos de prueba”.
7. GitHub: ramas/commits, Issues y Pull Requests con URL y estado visibles; esta evidencia remota aún no está disponible localmente.

## Archivos modificados por esta entrega

- `backend/src/main/java/com/perunec/backend/controller/` (anotaciones de autorización en diez controladores).
- `backend/src/test/java/com/perunec/backend/AdministrativeAuthorizationTest.java` (nueva).
- `docs/evidencias-informe-final.md` (este informe).
- `docs/esquema-perunec-2026-12-17.sql` (dump schema-only real de PostgreSQL).
- `docs/kpi-perunec.sql` (consultas K1–K7).
- `docs/postman-perunec-evidencias.json` (colección exportable, sin credenciales).

Pendientes de cierre: resolver Flutter SDK y ejecutar analyzer/tests; preparar una cuenta/contraseña válida en base efímera para probar JWT/rol y completar Postman (colección creada); elegir si la API debe devolver 401 para anónimos o conservar su 403 actual; definir periodo/frecuencia de K8; capturas de pantalla manuales; Issues/PR remotos y cloud siguen fuera de esta ejecución.
