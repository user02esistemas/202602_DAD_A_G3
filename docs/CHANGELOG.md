# Historial de cambios

## 2026-12-17

- Añadido el seguimiento de unidades por número de serie en catálogo, recepción, preparación de pedidos, caja y reclamos. Las migraciones V35 a V37 incorporan las unidades y registran las existencias previas.
- Actualizados los estados de pedidos y la consulta de boletas en PDF. La tienda incorpora cambios en catálogo, perfil, carrito, mapa de entrega y tarjeta de demostración opcional, con integración en el cliente Flutter.
- El backend lee la clave de Brevo de la variable `BREVO_API_KEY`. Se retiró del repositorio el ZIP anterior que incluía la configuración local.

## 2026-12-14

- Añadido Docker Compose para ejecutar Spring Boot, PostgreSQL y los dos sitios React. Nginx reenvía la API, las cargas y WebSocket al backend. Incluye instrucciones para conectar el APK por USB. Se verificaron ambos sitios, la API, las imágenes, una sesión STOMP y el catálogo del APK Android 9 con la base local restaurada al volumen de Docker.
- Añadidos la tarjeta de demostración guardada y animada, los QR de prueba, el selector de entrega en mapa y el flujo Android de Google. El panel de reparto usa las coordenadas confirmadas que guarda el pedido mediante V32. La migración V33 vincula las cuentas Google mediante su identificador de proveedor. En el emulador, una compra de prueba con tarjeta guardada conservó el punto ajustado en el mapa. Google requiere completar la verificación del cliente OAuth Android.
- Ampliado el cliente Android con carrusel real, ampliación de imágenes, alta rápida al carrito, acceso y registro por correo, checkout simulado e historial de compras. Añadida la API de perfil de cliente y devoluciones propias, además de la migración V31 para guardar una dirección preferida.
- Completada la navegación móvil con menú de categorías y perfil de invitado, búsqueda, filtros, fichas de producto y carrito flotante de sesión. Usa las categorías activas de la API, cuyo modelo actual es plano. Cuatro pruebas de widgets cubren navegación, filtros, búsqueda, carrito y recuperación ante errores. En Android 9 se verificó la categoría Mouse, la ficha y el subtotal del carrito con el backend local.
- Añadida la base de la tienda Android en Flutter para API 28 o superior. Incluye navegación, catálogo de solo lectura conectado a Spring y estados de carga, error y reintento. Verificado con dos pruebas de widgets, análisis estático y el APK de depuración en un emulador Android 9 y un teléfono Android 16. Ambos mostraron los productos del backend local.
