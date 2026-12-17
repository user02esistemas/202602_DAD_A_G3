import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:qr_flutter/qr_flutter.dart';

import 'catalog_api.dart';
import 'shop_session.dart';
import 'store_api.dart';

part 'shopping_screens.dart';
part 'account_screens.dart';
part 'delivery_payment.dart';

const _red = Color(0xffe31a22);
const _navy = Color(0xff0b1f4d);
const _ink = Color(0xff111827);
const _surface = Color(0xfff6f7f9);
const _muted = Color(0xff525866);
const _border = Color(0xffe2e8f0);

enum _StoreTab { home, offers, catalog }

class StoreApp extends StatelessWidget {
  const StoreApp({super.key, required this.fetchCatalog, this.session});
  final ShopSession? session;
  final Future<Catalog> Function() fetchCatalog;

  @override
  Widget build(BuildContext context) {
    final colors = ColorScheme.fromSeed(
      seedColor: _red,
    ).copyWith(primary: _red);
    return MaterialApp(
      title: 'PeruNec',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: colors,
        scaffoldBackgroundColor: _surface,
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          foregroundColor: _ink,
          surfaceTintColor: Colors.transparent,
        ),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: Colors.white,
          indicatorColor: Color(0xffffe5e7),
          surfaceTintColor: Colors.transparent,
          height: 66,
        ),
        inputDecorationTheme: const InputDecorationTheme(
          border: OutlineInputBorder(),
        ),
      ),
      home: _StoreShell(fetchCatalog: fetchCatalog, session: session),
    );
  }
}

class _StoreShell extends StatefulWidget {
  const _StoreShell({required this.fetchCatalog, this.session});
  final ShopSession? session;
  final Future<Catalog> Function() fetchCatalog;

  @override
  State<_StoreShell> createState() => _StoreShellState();
}

class _StoreShellState extends State<_StoreShell> {
  late final _cart = _Cart(widget.session);
  late final Timer _catalogTimer;
  late final AppLifecycleListener _lifecycle;
  bool _updating = false;
  final _search = TextEditingController();
  final _searchFocus = FocusNode();
  Catalog? _catalog;
  Category? _category;
  _Filters _filters = const _Filters();
  _StoreTab _tab = _StoreTab.home;
  bool _searching = false;
  bool _loading = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _reload();
    _catalogTimer = Timer.periodic(const Duration(seconds: 15), (_) {
      if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed) {
        _reload(quiet: true);
      }
    });
    _lifecycle = AppLifecycleListener(onResume: () => _reload(quiet: true));
  }

  @override
  void dispose() {
    _catalogTimer.cancel();
    _lifecycle.dispose();
    _cart.dispose();
    _search.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  Future<void> _reload({bool quiet = false}) async {
    if (_updating) return;
    _updating = true;
    if (!quiet) {
      setState(() {
        _loading = true;
        _failed = false;
      });
    }
    try {
      final catalog = await widget.fetchCatalog();
      if (!mounted) return;
      _cart.updateCatalog(catalog.products);
      setState(() {
        _catalog = catalog;
        _failed = false;
        if (_category != null &&
            !catalog.categories.any(
              (category) => category.id == _category!.id,
            )) {
          _category = null;
          _filters = const _Filters();
        }
      });
    } catch (_) {
      if (mounted && !quiet) setState(() => _failed = true);
    } finally {
      _updating = false;
      if (mounted && _loading) setState(() => _loading = false);
    }
  }

  void _goHome() {
    _searchFocus.unfocus();
    setState(() {
      _tab = _StoreTab.home;
      _category = null;
      _searching = false;
      _search.clear();
      _filters = const _Filters();
    });
  }

  void _openOffers({bool search = false}) {
    setState(() {
      _tab = _StoreTab.offers;
      _category = null;
      _searching = search;
      _search.clear();
      _filters = const _Filters();
    });
    if (!search) _searchFocus.unfocus();
  }

  void _openCatalog({Category? category, bool search = false}) {
    setState(() {
      _tab = _StoreTab.catalog;
      _category = category;
      _searching = search;
      _search.clear();
      _filters = const _Filters();
    });
    if (search) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _searching) _searchFocus.requestFocus();
      });
    } else {
      _searchFocus.unfocus();
    }
  }

  Future<void> _openFilters(List<Product> categoryProducts) async {
    _searchFocus.unfocus();
    final brands = {
      if (_catalog case final catalog?)
        for (final id in _category?.brandIds ?? catalog.brands.keys)
          ?catalog.brands[id],
      for (final product in categoryProducts)
        if (product.brand case final brand? when brand.isNotEmpty) brand,
    }.toList()..sort();
    final filters = await showModalBottomSheet<_Filters>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => _FilterSheet(initial: _filters, brands: brands),
    );
    if (mounted && filters != null) setState(() => _filters = filters);
  }

  void _openPromotion(Promotion promotion) {
    final link = Uri.tryParse(promotion.link ?? '');
    if (link != null &&
        link.pathSegments.length == 2 &&
        link.pathSegments.first == 'producto') {
      for (final product in _catalog?.products ?? const <Product>[]) {
        if (product.id.toString() == link.pathSegments.last) {
          _openProduct(product);
          return;
        }
      }
    }
    final categoryName = link?.queryParameters['categoria'];
    final brand = link?.queryParameters['marca'];
    Category? category;
    for (final candidate in _catalog?.categories ?? const <Category>[]) {
      if (_normalizeSearch(candidate.name) ==
          _normalizeSearch(categoryName ?? '')) {
        category = candidate;
        break;
      }
    }
    _openCatalog(category: category);
    if (brand != null && brand.isNotEmpty) {
      setState(() => _filters = _Filters(brands: {brand}));
    }
  }

  void _openProduct(Product product) {
    _searchFocus.unfocus();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => _ProductScreen(product: product, cart: _cart),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final products = _catalog?.products ?? const <Product>[];
    final categories = _catalog?.categories ?? const <Category>[];
    final offerProducts =
        products.where((product) => product.hasOffer && product.stock > 0).toList()
          ..sort((a, b) => b.effectiveDiscount.compareTo(a.effectiveDiscount));
    final categoryProducts = _category == null
        ? products
        : products
              .where((product) => product.categoryId == _category!.id)
              .toList();
    final isHome = _tab == _StoreTab.home;
    final isOffers = _tab == _StoreTab.offers;
    final query = _normalizeSearch(_search.text.trim());
    final visible = isHome
        ? ([...products]
                ..sort((a, b) => (b.stock > 0 ? 1 : 0).compareTo(a.stock > 0 ? 1 : 0)))
              .take(4)
              .toList()
        : _filters.apply(
            (isOffers ? offerProducts : categoryProducts).where((product) {
              final searchable = [
                product.name,
                product.brand,
                product.category,
                product.sku,
              ].whereType<String>().join(' ');
              return _normalizeSearch(searchable).contains(query);
            }),
          );

    return PopScope(
      canPop: isHome,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !isHome) _goHome();
      },
      child: Scaffold(
        appBar: AppBar(
          leading: Builder(
            builder: (context) => IconButton(
              tooltip: 'Abrir menú',
              icon: const Icon(Icons.menu_rounded),
              onPressed: () {
                Scaffold.of(context).openDrawer();
                _reload(quiet: true);
              },
            ),
          ),
          title: Image.asset(
            'assets/perunec-logo.png',
            height: 28,
            fit: BoxFit.contain,
            gaplessPlayback: true,
            semanticLabel: 'PeruNec',
          ),
          actions: [
            IconButton(
              tooltip: 'Buscar productos',
              icon: const Icon(Icons.search_rounded),
              onPressed: () => _openCatalog(search: true),
            ),
            const SizedBox(width: 8),
          ],
        ),
        drawer: _StoreDrawer(
          session: widget.session,
          categories: categories,
          selectedCategory: _category,
          offerCount: offerProducts.length,
          loading: _loading,
          failed: _failed,
          onOpenProfile: () {
            Navigator.of(context).pop();
            Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => _ProfileScreen(session: widget.session),
              ),
            );
          },
          onOpenOffers: () {
            Navigator.of(context).pop();
            _openOffers();
          },
          onSelectCategory: (category) {
            Navigator.of(context).pop();
            _openCatalog(category: category);
          },
          onRetry: _reload,
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tab.index,
          onDestinationSelected: (index) {
            if (index == 0) {
              _goHome();
            } else if (index == 1) {
              _openOffers();
            } else {
              _openCatalog();
            }
          },
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home_rounded, color: _red),
              label: 'Inicio',
            ),
            NavigationDestination(
              icon: Icon(Icons.local_offer_outlined),
              selectedIcon: Icon(Icons.local_offer_rounded, color: _red),
              label: 'Ofertas',
            ),
            NavigationDestination(
              icon: Icon(Icons.storefront_outlined),
              selectedIcon: Icon(Icons.storefront_rounded, color: _red),
              label: 'Catálogo',
            ),
          ],
        ),
        floatingActionButton: _CartButton(cart: _cart),
        floatingActionButtonLocation: FloatingActionButtonLocation.endFloat,
        body: RefreshIndicator(
          onRefresh: _reload,
          child: ListView(
            key: ValueKey((_tab, _category?.id, _searching)),
            physics: const AlwaysScrollableScrollPhysics(),
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            padding: const EdgeInsets.fromLTRB(18, 14, 18, 96),
            children: [
              if (isHome) ...[
                if (_catalog?.promotions case final promotions?
                    when promotions.isNotEmpty)
                  _PromotionCarousel(
                    promotions: promotions,
                    onOpen: _openPromotion,
                  )
                else
                  _HomeBanner(
                    image: products.firstOrNull?.image,
                    onPressed: _openCatalog,
                  ),
                if (categories.isNotEmpty) ...[
                  const SizedBox(height: 22),
                  const _Heading('Categorías'),
                  const SizedBox(height: 12),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (final category in categories)
                          Padding(
                            padding: const EdgeInsets.only(right: 14),
                            child: _CategoryQuickItem(
                              category: category,
                              selected: _category?.id == category.id,
                              onTap: () => _openCatalog(category: category),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
                if (offerProducts.isNotEmpty) ...[
                  const SizedBox(height: 22),
                  Row(
                    children: [
                      const Expanded(child: _Heading('Ofertas')),
                      TextButton(
                        onPressed: _openOffers,
                        child: const Text(
                          'Ver todas ›',
                          style: TextStyle(color: _navy, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (final product in offerProducts)
                          Padding(
                            padding: const EdgeInsets.only(right: 12),
                            child: _OfferStripCard(
                              product: product,
                              onTap: () => _openProduct(product),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 22),
              ],
              if (isOffers) ...[
                Container(
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: _navy,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.local_offer_rounded, color: Colors.white, size: 22),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          offerProducts.isEmpty
                              ? 'Explora nuestras ofertas disponibles'
                              : '${offerProducts.length} ${offerProducts.length == 1 ? 'producto' : 'productos'} en oferta hoy',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w800,
                            fontSize: 14,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              Row(
                children: [
                  Expanded(
                    child: _Heading(
                      isHome
                          ? 'Productos'
                          : isOffers
                          ? 'Ofertas'
                          : _category?.name ?? 'Catálogo',
                    ),
                  ),
                  if (!isHome)
                    TextButton.icon(
                      onPressed: () => _openFilters(isOffers ? offerProducts : categoryProducts),
                      icon: const Icon(Icons.tune_rounded, color: _navy),
                      label: Text(
                        _filters.active ? 'Filtros activos' : 'Filtros',
                        style: TextStyle(
                          color: _filters.active ? _red : _navy,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                ],
              ),
              if (!isHome) ...[
                const SizedBox(height: 8),
                _QuickFilterStrip(
                  filters: _filters,
                  isOffers: isOffers,
                  onChanged: (next) => setState(() => _filters = next),
                ),
              ],
              if (_searching) ...[
                const SizedBox(height: 10),
                TextField(
                  controller: _search,
                  focusNode: _searchFocus,
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    labelText: 'Buscar en toda la tienda',
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: IconButton(
                      tooltip: 'Limpiar búsqueda',
                      onPressed: () => setState(_search.clear),
                      icon: const Icon(Icons.clear),
                    ),
                  ),
                  onChanged: (_) => setState(() {}),
                ),
              ],
              const SizedBox(height: 12),
              if (_loading)
                const LinearProgressIndicator(
                  semanticsLabel: 'Cargando catálogo',
                ),
              if (_failed)
                _SectionMessage(
                  icon: Icons.wifi_off_rounded,
                  title: 'No se pudo cargar el catálogo',
                  message: 'Revisa la conexión y vuelve a intentarlo.',
                  action: 'Reintentar',
                  onPressed: _reload,
                ),
              if (!_loading && !_failed && visible.isEmpty)
                _SectionMessage(
                  icon: Icons.inventory_2_outlined,
                  title: 'Sin productos',
                  message: _filters.active || query.isNotEmpty
                      ? 'Prueba con otra búsqueda o ajusta los filtros.'
                      : 'Los productos publicados aparecerán aquí.',
                ),
              for (final product in visible)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _ProductTile(
                    product: product,
                    onTap: () => _openProduct(product),
                    cart: _cart,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

String _normalizeSearch(String value) {
  return value
      .toLowerCase()
      .replaceAll(RegExp('[áàäâ]'), 'a')
      .replaceAll(RegExp('[éèëê]'), 'e')
      .replaceAll(RegExp('[íìïî]'), 'i')
      .replaceAll(RegExp('[óòöô]'), 'o')
      .replaceAll(RegExp('[úùüû]'), 'u');
}

class _Heading extends StatelessWidget {
  const _Heading(this.label);
  final String label;

  @override
  Widget build(BuildContext context) => Text(
    label,
    style: const TextStyle(
      color: _ink,
      fontSize: 23,
      fontWeight: FontWeight.w900,
      letterSpacing: -.5,
    ),
  );
}

class _PromotionCarousel extends StatefulWidget {
  const _PromotionCarousel({required this.promotions, required this.onOpen});
  final List<Promotion> promotions;
  final ValueChanged<Promotion> onOpen;

  @override
  State<_PromotionCarousel> createState() => _PromotionCarouselState();
}

class _PromotionCarouselState extends State<_PromotionCarousel> {
  final _pages = PageController();
  late final Timer _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (_pages.hasClients &&
          widget.promotions.length > 1 &&
          ModalRoute.of(context)?.isCurrent == true) {
        _pages.animateToPage(
          (_page + 1) % widget.promotions.length,
          duration: const Duration(milliseconds: 320),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    _timer.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    children: [
      SizedBox(
        height: 220,
        child: PageView.builder(
          controller: _pages,
          itemCount: widget.promotions.length,
          onPageChanged: (page) => setState(() => _page = page),
          itemBuilder: (context, index) {
            final promotion = widget.promotions[index];
            return Material(
              color: _navy,
              borderRadius: BorderRadius.circular(20),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => widget.onOpen(promotion),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (promotion.image case final url?)
                      Image.network(
                        url.toString(),
                        fit: BoxFit.cover,
                        cacheWidth: 1080,
                        errorBuilder: (_, _, _) => const SizedBox.shrink(),
                      ),
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Color(0x10000000), Color(0xdd0b1f4d)],
                        ),
                      ),
                    ),
                    Align(
                      alignment: Alignment.bottomLeft,
                      child: Padding(
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              promotion.title,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 24,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            if (promotion.subtitle case final subtitle?
                                when subtitle.isNotEmpty)
                              Text(
                                subtitle,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(color: Colors.white),
                              ),
                            const SizedBox(height: 6),
                            const Text(
                              'Ver promoción  ›',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
      if (widget.promotions.length > 1)
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var index = 0; index < widget.promotions.length; index++)
              Padding(
                padding: const EdgeInsets.fromLTRB(3, 8, 3, 0),
                child: Icon(
                  Icons.circle,
                  size: 8,
                  color: index == _page ? _red : _border,
                ),
              ),
          ],
        ),
    ],
  );
}

Future<void> _addToCart(
  BuildContext context,
  _Cart cart,
  Product product,
  int quantity,
) async {
  final added = await cart.setQuantity(
    product,
    cart.quantityFor(product.id) + quantity,
  );
  if (!context.mounted) return;
  final messenger = ScaffoldMessenger.of(context);
  messenger.hideCurrentSnackBar();
  messenger.showSnackBar(
    SnackBar(
      content: Text(
        added
            ? 'Producto añadido al carrito'
            : cart.error ?? 'No hay más unidades disponibles.',
      ),
    ),
  );
}

class _GalleryScreen extends StatefulWidget {
  const _GalleryScreen({required this.images, required this.initial});
  final List<Uri> images;
  final int initial;

  @override
  State<_GalleryScreen> createState() => _GalleryScreenState();
}

class _GalleryScreenState extends State<_GalleryScreen> {
  late int _index = widget.initial;
  late final _pages = PageController(initialPage: _index);

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: _ink,
    appBar: AppBar(
      title: Text('Foto ${_index + 1} de ${widget.images.length}'),
    ),
    body: PageView.builder(
      controller: _pages,
      itemCount: widget.images.length,
      onPageChanged: (index) => setState(() => _index = index),
      itemBuilder: (context, index) => InteractiveViewer(
        maxScale: 5,
        child: Center(
          child: _ProductImage(
            uri: widget.images[index],
            resolution: null,
            background: Colors.white,
          ),
        ),
      ),
    ),
  );
}

class _HomeBanner extends StatelessWidget {
  const _HomeBanner({required this.image, required this.onPressed});

  final Uri? image;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: _navy,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Tecnología y accesorios',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 27,
                    height: 1.07,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -.8,
                  ),
                ),
                const SizedBox(height: 14),
                FilledButton(
                  onPressed: onPressed,
                  child: const Text('Ver catálogo'),
                ),
              ],
            ),
          ),
          if (image != null && MediaQuery.sizeOf(context).width >= 350) ...[
            const SizedBox(width: 10),
            SizedBox(width: 96, height: 96, child: _ProductImage(uri: image)),
          ],
        ],
      ),
    );
  }
}

class _CategoryAvatar extends StatelessWidget {
  const _CategoryAvatar({
    required this.category,
    this.size = 72,
    this.selected = false,
  });

  final Category category;
  final double size;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final letter = category.name.trim().isNotEmpty
        ? category.name.trim()[0].toUpperCase()
        : '?';
    final fallback = ColoredBox(
      color: _red,
      child: Center(
        child: Text(
          letter,
          style: TextStyle(
            color: Colors.white,
            fontSize: size * 0.36,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
    );
    final image = category.image;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: image != null ? Colors.white : _red,
        border: Border.all(
          color: selected ? _red : const Color(0xffe2e8f0),
          width: selected ? 2.2 : 1.5,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0d0f172a),
            blurRadius: 8,
            offset: Offset(0, 3),
          ),
        ],
      ),
      child: ClipOval(
        child: image == null
            ? fallback
            : Padding(
                padding: EdgeInsets.all(size * 0.1),
                child: Image.network(
                  image.toString(),
                  fit: BoxFit.contain,
                  cacheWidth: 240,
                  errorBuilder: (_, _, _) => fallback,
                ),
              ),
      ),
    );
  }
}

class _CategoryQuickItem extends StatelessWidget {
  const _CategoryQuickItem({
    required this.category,
    required this.onTap,
    this.selected = false,
  });

  final Category category;
  final VoidCallback onTap;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: category.name,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: SizedBox(
          width: 82,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _CategoryAvatar(category: category, size: 70, selected: selected),
              const SizedBox(height: 8),
              Text(
                category.name,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: _ink,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                  height: 1.2,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ProductTags extends StatelessWidget {
  const _ProductTags({required this.product, this.includeDiscount = true});
  final Product product;
  final bool includeDiscount;

  @override
  Widget build(BuildContext context) {
    final available = product.stock > 0;
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        if (includeDiscount && product.hasOffer)
          _StatusBadge(
            label: '-${product.effectiveDiscount}%',
            bg: _red,
            fg: Colors.white,
          ),
        if (product.freeShipping)
          const _StatusBadge(
            label: 'Envío gratis',
            icon: Icons.local_shipping_outlined,
            bg: Color(0xffecfdf5),
            border: Color(0xffa7f3d0),
            fg: Color(0xff065f46),
          ),
        if (!available)
          const _StatusBadge(
            label: 'Agotado',
            bg: Color(0xfff1f5f9),
            border: Color(0xffcbd5e1),
            fg: Color(0xff475569),
          )
        else if (product.isLowStock)
          _StatusBadge(
            label: product.stock == 1
                ? 'Última unidad'
                : 'Stock limitado (${product.stock})',
            bg: const Color(0xfffffbeb),
            border: const Color(0xfffde68a),
            fg: const Color(0xff92400e),
          )
        else
          const _StatusBadge(
            label: 'Disponible',
            bg: Color(0xffecfdf5),
            border: Color(0xffa7f3d0),
            fg: Color(0xff065f46),
          ),
      ],
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({
    required this.label,
    required this.bg,
    required this.fg,
    this.border,
    this.icon,
  });

  final String label;
  final Color bg;
  final Color fg;
  final Color? border;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        border: border == null ? null : Border.all(color: border!),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: fg),
            const SizedBox(width: 4),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

class _OfferStripCard extends StatelessWidget {
  const _OfferStripCard({required this.product, required this.onTap});
  final Product product;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: _border),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: SizedBox(
          width: 196,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Stack(
                  children: [
                    SizedBox(
                      width: double.infinity,
                      height: 110,
                      child: _ProductImage(
                        uri: product.image,
                        outOfStock: product.stock <= 0,
                      ),
                    ),
                    if (product.hasOffer && product.stock > 0)
                      Positioned(
                        top: 6,
                        left: 6,
                        child: _StatusBadge(
                          label: '-${product.effectiveDiscount}%',
                          bg: _red,
                          fg: Colors.white,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  product.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: _ink,
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 2,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      product.priceLabel,
                      style: const TextStyle(
                        color: _red,
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    if (product.regularPriceLabel case final oldPrice?)
                      Text(
                        oldPrice,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: _muted,
                          fontSize: 11,
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                _ProductTags(product: product, includeDiscount: false),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ProductTile extends StatelessWidget {
  const _ProductTile({
    required this.product,
    required this.onTap,
    required this.cart,
  });
  final _Cart cart;
  final Product product;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: _border),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onTap,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Stack(
                    children: [
                      SizedBox(
                        width: 92,
                        height: 92,
                        child: _ProductImage(
                          uri: product.image,
                          outOfStock: product.stock <= 0,
                        ),
                      ),
                      if (product.hasOffer && product.stock > 0)
                        Positioned(
                          top: 4,
                          left: 4,
                          child: _StatusBadge(
                            label: '-${product.effectiveDiscount}%',
                            bg: _red,
                            fg: Colors.white,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (product.brand case final brand? when brand.isNotEmpty)
                          Text(
                            brand.toUpperCase(),
                            style: const TextStyle(
                              color: _muted,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.4,
                            ),
                          )
                        else if (product.category case final category?
                            when category.isNotEmpty)
                          Text(
                            category,
                            style: const TextStyle(color: _muted, fontSize: 12),
                          ),
                        const SizedBox(height: 2),
                        Text(
                          product.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: _ink,
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            height: 1.25,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 8,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Text(
                              product.priceLabel,
                              style: TextStyle(
                                color: product.hasOffer ? _red : _navy,
                                fontSize: 18,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            if (product.regularPriceLabel case final oldPrice?)
                              Text(
                                oldPrice,
                                style: const TextStyle(
                                  color: _muted,
                                  fontSize: 12.5,
                                  decoration: TextDecoration.lineThrough,
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 7),
                        _ProductTags(product: product, includeDiscount: false),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(0, 44),
                      foregroundColor: _navy,
                      side: const BorderSide(color: Color(0xffcbd5e1)),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    onPressed: onTap,
                    child: const Text(
                      'Ver detalle',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                ListenableBuilder(
                  listenable: cart,
                  builder: (context, _) => Tooltip(
                    message: 'Agregar ${product.name} al carrito',
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(0, 44),
                        backgroundColor: _navy,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      onPressed:
                          cart.busy ||
                              product.stock <= cart.quantityFor(product.id)
                          ? null
                          : () => _addToCart(context, cart, product, 1),
                      icon: const Icon(Icons.add_shopping_cart_rounded, size: 18),
                      label: const Text(
                        'Agregar',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ProductImage extends StatelessWidget {
  const _ProductImage({
    required this.uri,
    this.resolution = 320,
    this.background = _surface,
    this.outOfStock = false,
  });
  final Uri? uri;
  final int? resolution;
  final Color background;
  final bool outOfStock;

  @override
  Widget build(BuildContext context) {
    const placeholder = Center(
      child: Icon(Icons.image_outlined, color: _muted, size: 27),
    );
    final rawImage = uri == null
        ? placeholder
        : Image.network(
            uri.toString(),
            fit: BoxFit.contain,
            cacheWidth: resolution,
            errorBuilder: (_, _, _) => placeholder,
          );
    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: ColoredBox(
        color: background,
        child: outOfStock
            ? Stack(
                fit: StackFit.expand,
                children: [
                  ImageFiltered(
                    imageFilter: ImageFilter.blur(sigmaX: 2.2, sigmaY: 2.2),
                    child: Opacity(opacity: 0.52, child: rawImage),
                  ),
                  Center(
                    child: Transform.rotate(
                      angle: -0.32,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: _navy.withValues(alpha: 0.9),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text(
                          'AGOTADO',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.1,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              )
            : rawImage,
      ),
    );
  }
}

class _QuickFilterStrip extends StatelessWidget {
  const _QuickFilterStrip({
    required this.filters,
    required this.isOffers,
    required this.onChanged,
  });

  final _Filters filters;
  final bool isOffers;
  final ValueChanged<_Filters> onChanged;

  @override
  Widget build(BuildContext context) {
    final sortLabel = switch (filters.sort) {
      _ProductSort.featured => 'Ordenar',
      _ => filters.sort.label,
    };
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          _QuickChip(
            label: sortLabel,
            icon: Icons.swap_vert_rounded,
            selected: filters.sort != _ProductSort.featured,
            onTap: () {
              final next = switch (filters.sort) {
                _ProductSort.featured => _ProductSort.priceAsc,
                _ProductSort.priceAsc => _ProductSort.priceDesc,
                _ProductSort.priceDesc => _ProductSort.discount,
                _ProductSort.discount => _ProductSort.featured,
              };
              onChanged(filters.copyWith(sort: next));
            },
          ),
          const SizedBox(width: 8),
          _QuickChip(
            label: 'Disponibles',
            selected: filters.availableOnly,
            onTap: () =>
                onChanged(filters.copyWith(availableOnly: !filters.availableOnly)),
          ),
          const SizedBox(width: 8),
          _QuickChip(
            label: 'Envío gratis',
            icon: Icons.local_shipping_outlined,
            selected: filters.freeShippingOnly,
            onTap: () => onChanged(
              filters.copyWith(freeShippingOnly: !filters.freeShippingOnly),
            ),
          ),
          if (!isOffers) ...[
            const SizedBox(width: 8),
            _QuickChip(
              label: 'En oferta',
              selected: filters.offersOnly,
              onTap: () =>
                  onChanged(filters.copyWith(offersOnly: !filters.offersOnly)),
            ),
          ],
          const SizedBox(width: 8),
          _QuickChip(
            label: 'Hasta S/ 200',
            selected: filters.min == null && filters.max == 200,
            onTap: () => onChanged(
              filters.min == null && filters.max == 200
                  ? filters.copyWith(clearMax: true)
                  : filters.copyWith(clearMin: true, max: 200),
            ),
          ),
          if (filters.active) ...[
            const SizedBox(width: 8),
            ActionChip(
              backgroundColor: const Color(0xfffef2f2),
              side: const BorderSide(color: Color(0xfffecaca)),
              label: const Text(
                'Limpiar',
                style: TextStyle(color: _red, fontWeight: FontWeight.w700, fontSize: 12),
              ),
              onPressed: () => onChanged(const _Filters()),
            ),
          ],
        ],
      ),
    );
  }
}

class _QuickChip extends StatelessWidget {
  const _QuickChip({
    required this.label,
    required this.selected,
    required this.onTap,
    this.icon,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      visualDensity: VisualDensity.compact,
      avatar: icon == null
          ? null
          : Icon(icon, size: 15, color: selected ? _navy : _muted),
      label: Text(
        label,
        style: TextStyle(
          fontSize: 12.5,
          fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
          color: selected ? _navy : _ink,
        ),
      ),
      selected: selected,
      showCheckmark: false,
      backgroundColor: Colors.white,
      selectedColor: const Color(0xffe0e7ff),
      side: BorderSide(color: selected ? _navy : _border),
      onSelected: (_) => onTap(),
    );
  }
}

class _SectionMessage extends StatelessWidget {
  const _SectionMessage({
    required this.icon,
    required this.title,
    required this.message,
    this.action,
    this.onPressed,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? action;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 34, color: _red),
            const SizedBox(height: 10),
            Text(
              title,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: _ink,
                fontWeight: FontWeight.w800,
                fontSize: 19,
              ),
            ),
            const SizedBox(height: 5),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: _muted),
            ),
            if (action case final label?)
              TextButton(onPressed: onPressed, child: Text(label)),
          ],
        ),
      ),
    );
  }
}

class _StoreDrawer extends StatelessWidget {
  const _StoreDrawer({
    required this.session,
    required this.categories,
    required this.selectedCategory,
    required this.offerCount,
    required this.loading,
    required this.failed,
    required this.onOpenProfile,
    required this.onOpenOffers,
    required this.onSelectCategory,
    required this.onRetry,
  });

  final ShopSession? session;
  final List<Category> categories;
  final Category? selectedCategory;
  final int offerCount;
  final bool loading;
  final bool failed;
  final VoidCallback onOpenProfile;
  final VoidCallback onOpenOffers;
  final ValueChanged<Category> onSelectCategory;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    final currentSession = session;
    if (currentSession == null) {
      return _buildDrawer(context, null);
    }
    return ListenableBuilder(
      listenable: currentSession,
      builder: (context, _) => _buildDrawer(context, currentSession),
    );
  }

  Widget _buildDrawer(BuildContext context, ShopSession? activeSession) {
    final topItems = <Widget>[
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
        child: Align(
          alignment: Alignment.centerLeft,
          child: Image.asset(
            'assets/perunec-logo.png',
            height: 26,
            fit: BoxFit.contain,
            gaplessPlayback: true,
          ),
        ),
      ),
      _DrawerUserCard(session: activeSession),
      ListTile(
        dense: true,
        visualDensity: VisualDensity.compact,
        leading: const Icon(Icons.person_outline_rounded, color: _navy),
        title: const Text(
          'Mi perfil',
          style: TextStyle(fontWeight: FontWeight.w600),
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: onOpenProfile,
      ),
      ListTile(
        dense: true,
        visualDensity: VisualDensity.compact,
        leading: const Icon(Icons.local_offer_outlined, color: _red),
        title: const Text(
          'Ofertas',
          style: TextStyle(color: _red, fontWeight: FontWeight.w800),
        ),
        trailing: offerCount == 0
            ? const Icon(Icons.chevron_right)
            : Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xfffef2f2),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '$offerCount',
                  style: const TextStyle(
                    color: _red,
                    fontWeight: FontWeight.w800,
                    fontSize: 12,
                  ),
                ),
              ),
        onTap: onOpenOffers,
      ),
      const Divider(height: 1, color: _border),
      Container(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(bottom: BorderSide(color: _border)),
        ),
        child: Row(
          children: [
            const Expanded(
              child: Text(
                'Categorías',
                style: TextStyle(
                  color: _ink,
                  fontWeight: FontWeight.w800,
                  fontSize: 14.5,
                ),
              ),
            ),
            if (categories.isNotEmpty)
              Text(
                '${categories.length}',
                style: const TextStyle(
                  color: _muted,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                ),
              ),
          ],
        ),
      ),
    ];

    final categoryItems = <Widget>[
      for (final category in categories)
        ListTile(
          leading: _CategoryAvatar(category: category, size: 34),
          title: Text(category.name),
          trailing: const Icon(Icons.chevron_right),
          selected: selectedCategory?.id == category.id,
          selectedColor: _red,
          onTap: () => onSelectCategory(category),
        ),
      if (categories.isEmpty)
        ListTile(
          title: Text(
            loading ? 'Cargando categorías…' : 'Sin categorías disponibles',
          ),
          onTap: failed ? onRetry : null,
        ),
    ];

    final footer = _DrawerAuthFooter(session: activeSession);

    return Drawer(
      backgroundColor: Colors.white,
      child: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            if (constraints.maxHeight < 360) {
              return ListView(
                children: [...topItems, ...categoryItems, footer],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                ...topItems,
                Expanded(
                  child: ListView(
                    key: const PageStorageKey('drawer_categories'),
                    padding: const EdgeInsets.only(bottom: 10),
                    children: categoryItems,
                  ),
                ),
                footer,
              ],
            );
          },
        ),
      ),
    );
  }
}

class _DrawerUserCard extends StatelessWidget {
  const _DrawerUserCard({required this.session});
  final ShopSession? session;

  @override
  Widget build(BuildContext context) {
    final profile = session?.profile;
    final restoring = session?.restoring == true && profile == null;
    final fullName = [
      profile?['firstName'],
      profile?['lastName'],
    ].whereType<String>().map((s) => s.trim()).where((s) => s.isNotEmpty).join(' ');
    final email = (profile?['email'] as String?)?.trim() ?? '';
    final title = restoring
        ? 'Verificando sesión…'
        : profile != null
            ? (fullName.isNotEmpty ? fullName : email)
            : 'Invitado';
    final subtitle = restoring
        ? 'Un momento por favor'
        : profile != null
            ? (email.isNotEmpty && fullName.isNotEmpty ? email : 'Sesión iniciada')
            : 'No has iniciado sesión';
    final initials = fullName
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 2, 12, 6),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: const Color(0xfff8fafc),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: _border),
        ),
        child: Row(
          children: [
            CircleAvatar(
              radius: 19,
              backgroundColor: profile != null ? _navy : const Color(0xffe2e8f0),
              child: profile != null && initials.isNotEmpty
                  ? Text(
                      initials,
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w800,
                        fontSize: 13,
                      ),
                    )
                  : Icon(
                      Icons.person_outline_rounded,
                      color: profile != null ? Colors.white : _navy,
                      size: 20,
                    ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: _ink,
                      fontWeight: FontWeight.w800,
                      fontSize: 14,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      if (profile != null) ...[
                        Container(
                          width: 7,
                          height: 7,
                          margin: const EdgeInsets.only(right: 5),
                          decoration: const BoxDecoration(
                            color: Color(0xff16a34a),
                            shape: BoxShape.circle,
                          ),
                        ),
                      ],
                      Expanded(
                        child: Text(
                          subtitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: _muted, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DrawerAuthFooter extends StatelessWidget {
  const _DrawerAuthFooter({required this.session});
  final ShopSession? session;

  @override
  Widget build(BuildContext context) {
    final activeSession = session;
    final signedIn = activeSession?.signedIn == true;
    final restoring = activeSession?.restoring == true && !signedIn;

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: _border)),
        boxShadow: [
          BoxShadow(
            color: Color(0x140f172a),
            blurRadius: 10,
            offset: Offset(0, -3),
          ),
        ],
      ),
      child: restoring
          ? const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Center(
                child: SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              ),
            )
          : signedIn
              ? OutlinedButton.icon(
                  onPressed: () async {
                    final scaffold = Scaffold.maybeOf(context);
                    final messenger = ScaffoldMessenger.maybeOf(context);
                    if (!await _askSignOutConfirmation(context)) return;
                    scaffold?.closeDrawer();
                    await activeSession!.signOut();
                    messenger?.showSnackBar(
                      const SnackBar(content: Text('Cerraste sesión.')),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: _red,
                    backgroundColor: const Color(0xfffef2f2),
                    side: const BorderSide(color: Color(0xfffecaca)),
                    minimumSize: const Size.fromHeight(44),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.logout_rounded, size: 18),
                  label: const Text(
                    'Cerrar sesión',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                )
              : Builder(
                  builder: (context) {
                    void openAuth({bool register = false}) {
                      if (activeSession == null) return;
                      Navigator.of(context).pop();
                      _openLogin(context, activeSession, register: register);
                    }

                    return Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        FilledButton.icon(
                          onPressed: activeSession == null
                              ? null
                              : () => openAuth(),
                          style: FilledButton.styleFrom(
                            backgroundColor: _navy,
                            foregroundColor: Colors.white,
                            minimumSize: const Size.fromHeight(42),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          icon: const Icon(Icons.login_rounded, size: 18),
                          label: const Text(
                            'Iniciar sesión',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                        const SizedBox(height: 8),
                        OutlinedButton.icon(
                          onPressed: activeSession == null
                              ? null
                              : () => openAuth(register: true),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: _navy,
                            side: const BorderSide(color: _border),
                            minimumSize: const Size.fromHeight(42),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          icon: const Icon(Icons.person_add_outlined, size: 18),
                          label: const Text(
                            'Registrarse',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    );
                  },
                ),
    );
  }
}
