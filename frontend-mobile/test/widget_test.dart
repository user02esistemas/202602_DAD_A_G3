import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:perunec_store/catalog_api.dart';
import 'package:perunec_store/shop_session.dart';
import 'package:perunec_store/store_api.dart';
import 'package:perunec_store/store_app.dart';

const catalog = Catalog(
  categories: [
    Category(id: 1, name: 'Audífonos'),
    Category(id: 2, name: 'Mouse'),
    Category(id: 3, name: 'Teclados'),
  ],
  products: [
    Product(
      id: 1,
      name: 'Audífonos Estudio',
      categoryId: 1,
      brand: 'Sony',
      description: 'Incluye cable de audio.',
      price: 120,
      stock: 2,
    ),
    Product(
      id: 2,
      name: 'Audífonos Viaje',
      categoryId: 1,
      brand: 'JBL',
      price: 60,
      stock: 0,
    ),
    Product(id: 3, name: 'Mouse Gamer', categoryId: 2, price: 80, stock: 4),
  ],
);

void main() {
  testWidgets('drawer opens real categories and the guest profile', (
    tester,
  ) async {
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => catalog));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();

    final drawer = find.byType(Drawer);
    Finder inDrawer(String label) =>
        find.descendant(of: drawer, matching: find.text(label));
    expect(inDrawer('Carrito'), findsNothing);
    expect(inDrawer('Teclados'), findsOneWidget);
    await tester.tap(inDrawer('Audífonos'));
    await tester.pumpAndSettle();
    expect(find.text('Audífonos Estudio'), findsOneWidget);
    expect(find.text('Mouse Gamer'), findsNothing);

    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();
    await tester.tap(inDrawer('Mi perfil'));
    await tester.pumpAndSettle();
    expect(find.text('Modo invitado'), findsOneWidget);
  });

  testWidgets('filters a category by brand, prices and availability', (
    tester,
  ) async {
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => catalog));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Audífonos').first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Filtros'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilterChip, 'Sony'));
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Precio mínimo'),
      '100',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Precio máximo'),
      '130',
    );
    await tester.ensureVisible(find.text('Solo disponibles'));
    await tester.tap(find.text('Solo disponibles'));
    await tester.tap(find.text('Aplicar filtros'));
    await tester.pumpAndSettle();
    expect(find.text('Audífonos Estudio'), findsOneWidget);
    expect(find.text('Audífonos Viaje'), findsNothing);
    expect(find.text('Filtros activos'), findsOneWidget);

    await tester.tap(find.byTooltip('Buscar productos'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'audifonos viaje');
    await tester.pumpAndSettle();
    expect(find.text('Audífonos Viaje'), findsOneWidget);
    expect(find.text('Agotado'), findsOneWidget);
    expect(find.text('Audífonos Estudio'), findsNothing);
  });

  testWidgets('detail adds quantity to the floating cart and can remove it', (
    tester,
  ) async {
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => catalog));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Audífonos Estudio'));
    await tester.pumpAndSettle();
    expect(find.text('Detalle del producto'), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, -260));
    await tester.pumpAndSettle();
    expect(find.text('Incluye cable de audio.'), findsOneWidget);
    await tester.tap(find.byTooltip('Sumar una unidad'));
    await tester.pump();
    await tester.tap(find.text('Agregar al carrito'));
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<FilledButton>(
            find.ancestor(
              of: find.text('Agregar al carrito'),
              matching: find.byWidgetPredicate(
                (widget) => widget is FilledButton,
              ),
            ),
          )
          .onPressed,
      isNull,
    );
    expect(find.byType(FloatingActionButton), findsOneWidget);
    await tester.tap(find.byTooltip('Abrir carrito'));
    await tester.pumpAndSettle();
    expect(find.text('Tu carrito'), findsOneWidget);
    expect(find.text('Subtotal   S/ 240.00'), findsOneWidget);

    await tester.tap(find.byTooltip('Restar una unidad'));
    await tester.pumpAndSettle();
    expect(find.text('Subtotal   S/ 120.00'), findsOneWidget);
    await tester.tap(find.byTooltip('Quitar Audífonos Estudio'));
    await tester.pumpAndSettle();
    expect(find.text('Tu carrito está vacío.'), findsOneWidget);
  });

  testWidgets('adds from the catalog without opening the product detail', (
    tester,
  ) async {
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => catalog));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Audífonos').first);
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Agregar Audífonos Estudio al carrito'));
    await tester.pumpAndSettle();
    expect(find.text('Detalle del producto'), findsNothing);
    await tester.tap(find.byTooltip('Abrir carrito'));
    await tester.pumpAndSettle();
    expect(find.text('Subtotal   S/ 120.00'), findsOneWidget);
  });

  testWidgets('offers a retry when the catalog request fails', (tester) async {
    var requests = 0;
    await tester.pumpWidget(
      StoreApp(
        fetchCatalog: () async {
          if (requests++ == 0) throw StateError('backend unavailable');
          return catalog;
        },
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('No se pudo cargar el catálogo'), findsOneWidget);
    await tester.tap(find.text('Reintentar'));
    await tester.pumpAndSettle();
    expect(find.text('Audífonos Estudio'), findsOneWidget);
  });

  testWidgets('login screen renders Google button with logo asset', (
    tester,
  ) async {
    final session = ShopSession(StoreApi('http://127.0.0.1:8080'))
      ..restoring = false;
    await tester.pumpWidget(
      StoreApp(fetchCatalog: () async => catalog, session: session),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mi perfil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Iniciar sesión'));
    await tester.pumpAndSettle();

    expect(find.text('Continuar con Google'), findsOneWidget);
    expect(find.byType(Image), findsWidgets);
  });

  testWidgets('product card opens detail via Ver detalle button and shows category circles', (
    tester,
  ) async {
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => catalog));
    await tester.pumpAndSettle();
    expect(find.text('A'), findsOneWidget);
    expect(find.text('M'), findsOneWidget);
    expect(find.text('T'), findsOneWidget);
    expect(find.text('Ver detalle'), findsWidgets);

    final detailBtn = find.widgetWithText(OutlinedButton, 'Ver detalle').first;
    await tester.drag(find.byType(ListView), const Offset(0, -140));
    await tester.pumpAndSettle();
    await tester.tap(detailBtn);
    await tester.pumpAndSettle();
    expect(find.text('Detalle del producto'), findsOneWidget);
  });

  testWidgets('shows offers section, discounts, free shipping and limited stock', (
    tester,
  ) async {
    const offerCatalog = Catalog(
      categories: [Category(id: 1, name: 'Laptos')],
      products: [
        Product(
          id: 10,
          name: 'Laptop Gamer MSI',
          categoryId: 1,
          brand: 'MSI',
          price: 2160,
          regularPrice: 2400,
          discountPercent: 10,
          freeShipping: true,
          stock: 1,
          minimumStock: 2,
        ),
        Product(
          id: 11,
          name: 'Teclado Estándar',
          categoryId: 1,
          brand: 'Logitech',
          price: 90,
          stock: 8,
        ),
      ],
    );
    await tester.pumpWidget(StoreApp(fetchCatalog: () async => offerCatalog));
    await tester.pumpAndSettle();

    expect(find.text('-10%'), findsWidgets);
    expect(find.text('Envío gratis'), findsWidgets);
    expect(find.text('Última unidad'), findsWidgets);

    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Ofertas'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Laptop Gamer MSI'), findsOneWidget);
    expect(find.text('Teclado Estándar'), findsNothing);
  });

  testWidgets('drawer pins profile, offers and auth buttons while many categories scroll', (
    tester,
  ) async {
    final session = ShopSession(StoreApi('http://127.0.0.1:8080'))
      ..restoring = false;
    final manyCategoriesCatalog = Catalog(
      categories: [
        for (var i = 1; i <= 18; i++) Category(id: i, name: 'Categoría $i'),
      ],
      products: catalog.products,
    );
    await tester.pumpWidget(
      StoreApp(fetchCatalog: () async => manyCategoriesCatalog, session: session),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();

    final drawer = find.byType(Drawer);
    Finder inDrawer(String label) =>
        find.descendant(of: drawer, matching: find.text(label));

    expect(inDrawer('Invitado'), findsOneWidget);
    expect(inDrawer('Mi perfil'), findsOneWidget);
    expect(inDrawer('Ofertas'), findsOneWidget);
    expect(inDrawer('Iniciar sesión'), findsOneWidget);
    expect(inDrawer('Registrarse'), findsOneWidget);

    await tester.scrollUntilVisible(
      inDrawer('Categoría 18'),
      200,
      scrollable: find.descendant(
        of: find.byKey(const PageStorageKey('drawer_categories')),
        matching: find.byType(Scrollable),
      ),
    );
    await tester.pumpAndSettle();

    expect(inDrawer('Categoría 18'), findsOneWidget);
    expect(inDrawer('Invitado'), findsOneWidget);
    expect(inDrawer('Mi perfil'), findsOneWidget);
    expect(inDrawer('Ofertas'), findsOneWidget);
    expect(inDrawer('Iniciar sesión'), findsOneWidget);
    expect(inDrawer('Registrarse'), findsOneWidget);

    await tester.tap(inDrawer('Registrarse'));
    await tester.pumpAndSettle();
    expect(find.text('Crear cuenta'), findsOneWidget);
    expect(find.text('Registrarme'), findsOneWidget);
  });

  testWidgets('drawer shows user name and sign out when signed in', (
    tester,
  ) async {
    final session = ShopSession(StoreApi('http://127.0.0.1:8080'))
      ..restoring = false
      ..profile = {
        'id': 1,
        'firstName': 'Denilson',
        'lastName': 'Sandoval',
        'email': 'denilson@perunec.pe',
      };
    await tester.pumpWidget(
      StoreApp(fetchCatalog: () async => catalog, session: session),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();

    final drawer = find.byType(Drawer);
    Finder inDrawer(String label) =>
        find.descendant(of: drawer, matching: find.text(label));

    expect(inDrawer('Denilson Sandoval'), findsOneWidget);
    expect(inDrawer('denilson@perunec.pe'), findsOneWidget);
    expect(inDrawer('Cerrar sesión'), findsOneWidget);
    expect(inDrawer('Iniciar sesión'), findsNothing);
    expect(inDrawer('Registrarse'), findsNothing);

    await tester.tap(inDrawer('Cerrar sesión'));
    await tester.pumpAndSettle();
    expect(find.text('¿Seguro que deseas cerrar sesión?'), findsOneWidget);
    await tester.tap(find.text('Cancelar'));
    await tester.pumpAndSettle();
    expect(session.signedIn, isTrue);

    await tester.tap(inDrawer('Cerrar sesión'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Sí, cerrar sesión'));
    await tester.pumpAndSettle();
    expect(session.signedIn, isFalse);

    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();
    expect(inDrawer('Invitado'), findsOneWidget);
    expect(inDrawer('Iniciar sesión'), findsOneWidget);
    expect(inDrawer('Registrarse'), findsOneWidget);
  });

  testWidgets('quick filters, AGOTADO out-of-stock overlay, and card CVV field work', (
    tester,
  ) async {
    final session = ShopSession(StoreApi('http://127.0.0.1:8080'))
      ..restoring = false
      ..profile = {
        'id': 1,
        'firstName': 'Denilson',
        'lastName': 'Sandoval',
        'email': 'denilson@perunec.pe',
      };
    const mixCatalog = Catalog(
      categories: [Category(id: 1, name: 'Laptos')],
      products: [
        Product(
          id: 1,
          name: 'Laptop Sin Stock',
          categoryId: 1,
          brand: 'MSI',
          price: 2160,
          regularPrice: 2400,
          discountPercent: 10,
          stock: 0,
        ),
        Product(
          id: 2,
          name: 'Mouse Económico',
          categoryId: 1,
          brand: 'Logitech',
          price: 120,
          freeShipping: true,
          stock: 5,
        ),
      ],
    );
    await tester.pumpWidget(
      StoreApp(fetchCatalog: () async => mixCatalog, session: session),
    );
    await tester.pumpAndSettle();

    // Out-of-stock product does not promote in Ofertas
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Ofertas'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Laptop Sin Stock'), findsNothing);

    // Catálogo shows available Mouse first and out-of-stock Laptop last with AGOTADO
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Catálogo'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Mouse Económico'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('AGOTADO'),
      200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    expect(find.text('AGOTADO'), findsOneWidget);
    expect(
      tester.getTopLeft(find.text('Mouse Económico')).dy,
      lessThan(tester.getTopLeft(find.text('Laptop Sin Stock')).dy),
    );

    // Quick category filter strip works
    await tester.scrollUntilVisible(
      find.widgetWithText(ChoiceChip, 'Envío gratis'),
      -200,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ChoiceChip, 'Envío gratis'));
    await tester.pumpAndSettle();
    expect(find.text('Mouse Económico'), findsOneWidget);
    expect(find.text('Laptop Sin Stock'), findsNothing);

    // Card add form includes CVV field
    await tester.tap(find.byTooltip('Abrir menú'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mi perfil'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mis tarjetas'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Agregar tarjeta'));
    await tester.pumpAndSettle();
    expect(find.text('CVV'), findsOneWidget);
  });
}
