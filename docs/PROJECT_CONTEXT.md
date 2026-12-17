# Sistema PeruNec

PeruNec reúne una tienda en línea y un sistema interno para gestionar catálogo, ventas, almacén y entregas. La tienda web, el sistema interno y el cliente Android consumen la misma API. El backend concentra el acceso a PostgreSQL.

| Módulo | Tecnología | Punto de entrada |
| --- | --- | --- |
| `backend/` | Java 21, Spring Boot 3.5, Maven Wrapper, JPA, PostgreSQL y Flyway | `backend/src/main/java/com/perunec/backend/BackendApplication.java` |
| `frontend-ecommerce/` | React 19, Vite 8, React Router, Tailwind y Axios | `frontend-ecommerce/src/main.jsx` |
| `frontend-sistemainterno/` | React 19, Vite 8, React Router, Tailwind y Axios | `frontend-sistemainterno/src/routes/AppRoutes.jsx` para las rutas |
| `frontend-mobile/` | Flutter, Dart y Android 9 o superior | `frontend-mobile/lib/main.dart` |

## Funciones

| Área | Funciones y código principal |
| --- | --- |
| Tienda pública | Inicio con carrusel, catálogo, filtros, detalle, carrito, registro, acceso con Google, checkout y consulta de pedidos. En `pages/`, `context/` y `hooks/` de la tienda. |
| Tienda Android | Inicio, catálogo, búsqueda global, filtros y ficha de producto con fotos. El menú lateral muestra categorías activas y perfil de invitado. El carrito flotante permite agregar desde catálogo, ajustar cantidades e iniciar el checkout. Los clientes con sesión comparten su carrito, tarjeta demo opcional y pedidos (con estados y seguimiento) con la web. El perfil móvil guarda los datos y una dirección preferida. Ver [arranque del cliente Android](../frontend-mobile/README.md). |
| Administración | Indicadores, reportes de ventas, gestión de usuarios, productos, categorías, marcas, proveedores, carrusel, órdenes de compra y reclamos. |
| Caja | Registro de ventas, consulta de series vendidas, historial y atención de reclamos. |
| Almacén | Registro de unidades por serie durante la recepción, asignación de unidades en la preparación de pedidos y gestión de despachos. |
| Reparto | Consulta de pedidos asignados y registro de entregas con evidencia. El backend registra estados y permite verificar entregas. |

Las pantallas operativas del panel están en `frontend-sistemainterno/src/pages/admin/`. El panel también contiene vistas en `/shop`, `/shop/product/:id` y `/shop/cart`.

## Arquitectura e integraciones

- Los controladores Java reciben solicitudes en `/api` y delegan la lógica a `service/`. `repository/` y `entity/` gestionan la persistencia. `dto/` contiene los contratos de entrada y salida. Las migraciones están en `backend/src/main/resources/db/migration/`.
- `AuthService` gestiona inicio de sesión, registro y acceso con Google. Spring Security usa JWT y controla permisos por rol. El panel aplica su propio control de navegación en `ProtectedRoute.jsx`.
- `CartService` sincroniza el carrito. `OrderService.checkout` procesa compras web y `SaleService` registra ventas de caja. `ClaimService` permite registrar y resolver reclamos. La interfaz de checkout incluye QR simulados.
- `SupplierOrderService` gestiona compras y recepciones de proveedores. `EnvioService` asigna repartidores, actualiza estados y registra evidencia de entrega. `EmailService` envía comprobantes y avisos vía Brevo. Los archivos se guardan en el directorio de carga configurado.
- La tienda escucha cambios de stock en `/topic/product-stock` mediante SockJS y STOMP. El backend publica los eventos por `/ws`.

## Flujos y contratos del e-commerce

| Flujo | API y lógica actual |
| --- | --- |
| Inicio y catálogo | `GET /api/public/carousel` lista las diapositivas activas. `GET /api/products/public?buscar=...` consulta el catálogo público. `GET /api/products/{id}` carga el detalle. Los contratos de producto están en `ProductController`, `ProductService` y `ProductResponseDto`. |
| Cuenta | `POST /api/auth/login`, `/api/auth/register-client` y `/api/auth/google` gestionan el acceso. La tienda envía el JWT como `Authorization: Bearer`. |
| Carrito | El visitante guarda el carrito en el navegador. Al iniciar sesión, la tienda lo fusiona mediante `POST /api/carrito/fusionar`. Con sesión, usa `GET /api/carrito`, `PUT /api/carrito/items` y `DELETE /api/carrito`. Spring identifica al propietario mediante el usuario autenticado. |
| Checkout e historial | `POST /api/pedidos/checkout` carga los productos, verifica existencias, calcula el importe con el precio de la base, registra la venta, descuenta stock y limpia el carrito. `GET /api/pedidos` devuelve los pedidos propios y `GET /api/pedidos/{id}/boleta` entrega el comprobante PDF cuando está disponible. |
| Operación interna | Caja registra ventas en `POST /api/sales`. Almacén registra recepciones en `PUT /api/supplier-orders/{id}/receive`. `/api/product-units` gestiona las unidades por serie. El panel gestiona pedidos y envíos mediante `/api/pedidos` y `/api/envios`. Las rutas React se filtran por rol y la API aplica sus propias reglas de acceso. |

## Actualización de existencias

| Flujo de escritura | Qué ocurre actualmente |
| --- | --- |
| Gestión de productos | `ProductService` emite avisos en algunas operaciones de mantenimiento. |
| Compra en la tienda | `OrderService.checkout` descuenta stock y llama a `publishStock` dentro de la transacción. |
| Venta en caja | `SaleService` descuenta y guarda stock sin llamar a `publishStock`. |
| Recepción de proveedor | `SupplierOrderService` aumenta y guarda stock sin llamar a `publishStock`. |

Las migraciones V35 a V37 añaden la tabla de unidades y completan las unidades faltantes para las existencias de productos que requieren seguimiento por serie.

`WebSocketConfig` expone `/ws` con SockJS y STOMP. `/topic/product-stock` transporta `productId` y `stock`. En la tienda, `useStockSocket` vuelve a suscribirse si recupera la conexión y entrega los avisos al detalle y al carrito. El evento solo lleva existencias. Para consultar el catálogo, los precios y las imágenes se usa la API REST.

## Pendientes de integración móvil

- El checkout de Android permite confirmar un punto en el mapa y guardar una tarjeta de prueba por cliente. La migración V32 añade las coordenadas al pedido y el panel de reparto las prefiere frente a la geocodificación de pedidos antiguos.
- La sesión móvil ya usa JWT y el catálogo consulta productos, categorías, marcas y promociones desde la misma API. El cliente actualiza esos datos cada 15 segundos mientras está visible. Verificar la integración STOMP desde Android conservando la compatibilidad SockJS de la tienda web.
- Cubrir las escrituras de caja y almacén, emitir los avisos tras confirmar la transacción y volver a consultar la API al reconectar. Validar también altas, bajas y cambios de catálogo en las pantallas que muestran listas.
- Probar la compra simultánea de la última unidad entre caja y e-commerce. El checkout comprueba el stock dentro de la transacción y hay que verificar la exclusión entre las operaciones concurrentes.
- Mantener el pago de la demo con datos de prueba. La tienda web genera QR simulados y tanto la tienda web como Flutter sincronizan la tarjeta opcional en `/api/mi-cuenta/tarjeta-demo` guardando únicamente titular, últimos 4 dígitos y vencimiento (sin CVV ni número completo). Integrar una pasarela real antes de habilitar cobros reales.
- Para desplegar, configurar los orígenes web de REST y WebSocket, conectar Spring a PostgreSQL y definir almacenamiento persistente para las imágenes y evidencias que ahora se guardan en disco local.

## Arranque con Docker

[Guía de Docker Compose](DOCKER.md) para levantar el backend, PostgreSQL y los dos sitios web, y conectar la app Android.

## Arranque local en PowerShell

Usa un JDK 21 compatible con el proyecto y Node.js 24, que se utilizó para verificar las compilaciones. Arranca PostgreSQL en el puerto `5432`. Si la base aún no existe, ejecuta `CREATE DATABASE perunec_db;` en PostgreSQL. Flyway aplica las migraciones al iniciar el backend. Para una base nueva gestionada por Flyway, empieza con la base vacía.

Abre una terminal por aplicación, cada una situada inicialmente en la raíz del repositorio. Ejecuta `npm.cmd ci` dentro de cada frontend la primera vez o cuando necesites reinstalar dependencias.

### Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Si las credenciales de tu PostgreSQL difieren de la configuración del proyecto, establece `SPRING_DATASOURCE_USERNAME` y `SPRING_DATASOURCE_PASSWORD` en esa terminal antes de arrancar. La API escucha en `http://localhost:8080`. Puedes consultar el catálogo público en `http://localhost:8080/api/products/public`.

Establece `BREVO_API_KEY` en la terminal del backend para habilitar el envío de correo en local. Docker Compose utiliza `PERUNEC_BREVO_API_KEY`.

### Sistema interno

```powershell
cd frontend-sistemainterno
$env:VITE_API_URL = "http://localhost:8080"
npm.cmd run dev
```

Abre `http://localhost:5173`.

### Tienda

```powershell
cd frontend-ecommerce
$env:VITE_API_URL = "http://localhost:8080"
npm.cmd run dev
```

Abre `http://localhost:5174`. La variable en PowerShell tiene prioridad sobre el archivo `.env`. Los clientes Axios agregan `/api` al origen.

## Verificación

Cada frontend ofrece `npm.cmd run build` y `npm.cmd run lint`. Desde `backend/`, `.\mvnw.cmd -DskipTests compile` compila Java. Para ejecutar `.\mvnw.cmd test`, configura una base de pruebas para el contexto de Spring.

El 17 de diciembre de 2026 se verificaron ambas compilaciones de Vite, 11 pruebas de Flutter y el análisis estático de Dart. Spring aplicó las 37 migraciones en una base PostgreSQL 18 vacía y pasó las 8 pruebas de Maven. Vite avisó que el paquete principal del panel supera los 500 kB minificados.
