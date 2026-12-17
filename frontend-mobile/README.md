# PeruNec para Android

Cliente Flutter del e-commerce de PeruNec. Android 9 (API 28) es la versión mínima. Inicio y Catálogo usan la barra inferior. El menú lateral muestra categorías y perfil. La app consulta productos, categorías, marcas y promociones del mismo backend al abrirse, al volver a primer plano y cada 15 segundos mientras está visible. Las fotos del detalle se pueden ampliar y el botón de cada tarjeta agrega una unidad al carrito flotante.

La cuenta usa los mismos endpoints de registro, acceso por correo, carrito, tarjetas y pedidos de la web. La sesión se almacena de forma segura en Android. El endpoint de cliente `/api/mi-cuenta` permite actualizar los datos personales y una dirección preferida, que se completa automáticamente al comprar, además de consultar los pedidos con sus estados y eventos de seguimiento.

## Ejecutar con el backend en Docker

Consulta la [guía de Docker Compose](../docs/DOCKER.md). El APK instalado puede llegar al backend en el puerto 8088 del equipo mediante ADB.

## Ejecutar en desarrollo

1. Arranca el backend y PostgreSQL según [el contexto del proyecto](../docs/PROJECT_CONTEXT.md). Comprueba que `http://localhost:8080/api/products/public` responde.
2. Enciende un emulador o conecta el teléfono con depuración USB. Ejecuta `flutter devices`.
3. Desde `frontend-mobile`, configura el túnel y ejecuta Flutter. Si `adb` no está en el PATH, usa el ejecutable de `platform-tools` del SDK de Android.

```powershell
adb -s ID_DEL_DISPOSITIVO reverse tcp:8080 tcp:8080
adb -s ID_DEL_DISPOSITIVO reverse tcp:5174 tcp:5174
flutter run -d ID_DEL_DISPOSITIVO
```

El modo de depuración usa `http://127.0.0.1:8080` por defecto. Con el emulador de Android también puedes usar el alias de red del equipo sin el túnel USB.

```powershell
flutter run -d ID_DEL_EMULADOR --dart-define=API_BASE_URL=http://10.0.2.2:8080
```

Para un backend remoto, pasa su origen HTTPS en `--dart-define=API_BASE_URL=https://tu-backend`. El cliente consulta `/api/products/public`, `/api/categories`, `/api/brands` y `/api/public/carousel`. Android permite HTTP solo en el APK de depuración.

## Pago y punto de entrega

Desde **Mi perfil → Mis tarjetas** puedes agregar manualmente una tarjeta de demostración (opcional), editarla o eliminarla. La tarjeta se voltea al tocarla y muestra datos enmascarados sincronizados con la tienda web. El checkout puede usar la tarjeta guardada o una tarjeta ingresada al momento. Yape y Plin muestran un QR de demostración. La API guarda solamente los últimos cuatro dígitos y el titular, sin CVV ni cobros reales.

En el checkout, elige Departamento, Provincia/Distrito y dirección, y abre **Ubicar entrega en el mapa**. Tanto la app móvil como la tienda web usan los mismos endpoints `/api/ubicaciones/buscar` e `/api/ubicaciones/inversa` de Spring sobre OpenStreetMap. Revisa el lugar, toca el punto exacto y pulsa **Confirmar punto de entrega**. El pedido guarda la latitud y la longitud y el mapa de reparto usa ese mismo punto.

## Acceso con Google en Android

Por defecto, el botón **Continuar con Google** vincula la sesión mediante la página `/login/mobile` de la tienda web (`STORE_WEB_URL`, por defecto `http://localhost:5174` en depuración) usando el mismo cliente OAuth web que ya funciona en la tienda. Si deseas usar el selector nativo de Android con `--dart-define=GOOGLE_NATIVE_ENABLED=true`, registra un cliente OAuth de tipo Android en Google Cloud usando el paquete `pe.perunec.perunec_store` y el SHA-1 de la firma (`cd android` y `.\gradlew.bat signingReport`). Si el cliente web cambia, configura `GOOGLE_OAUTH_CLIENT_ID` en Spring y `--dart-define=GOOGLE_SERVER_CLIENT_ID=...` en Flutter con el mismo ID.

## Verificación

```powershell
flutter analyze
flutter test
flutter build apk --debug
```

El APK para pruebas queda en `build/app/outputs/flutter-apk/app-debug.apk`.
