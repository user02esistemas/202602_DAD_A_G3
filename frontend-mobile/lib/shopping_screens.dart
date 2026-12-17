part of 'store_app.dart';

enum _ProductSort {
  featured('Destacados'),
  priceAsc('Menor precio'),
  priceDesc('Mayor precio'),
  discount('Mayor descuento');

  const _ProductSort(this.label);
  final String label;
}

class _Filters {
  const _Filters({
    this.brands = const {},
    this.min,
    this.max,
    this.availableOnly = false,
    this.offersOnly = false,
    this.freeShippingOnly = false,
    this.sort = _ProductSort.featured,
  });

  final Set<String> brands;
  final num? min;
  final num? max;
  final bool availableOnly;
  final bool offersOnly;
  final bool freeShippingOnly;
  final _ProductSort sort;

  int get activeCount =>
      brands.length +
      ((min != null || max != null) ? 1 : 0) +
      (availableOnly ? 1 : 0) +
      (offersOnly ? 1 : 0) +
      (freeShippingOnly ? 1 : 0) +
      (sort != _ProductSort.featured ? 1 : 0);

  bool get active => activeCount > 0;

  _Filters copyWith({
    Set<String>? brands,
    num? min,
    bool clearMin = false,
    num? max,
    bool clearMax = false,
    bool? availableOnly,
    bool? offersOnly,
    bool? freeShippingOnly,
    _ProductSort? sort,
  }) => _Filters(
    brands: brands ?? this.brands,
    min: clearMin ? null : (min ?? this.min),
    max: clearMax ? null : (max ?? this.max),
    availableOnly: availableOnly ?? this.availableOnly,
    offersOnly: offersOnly ?? this.offersOnly,
    freeShippingOnly: freeShippingOnly ?? this.freeShippingOnly,
    sort: sort ?? this.sort,
  );

  bool matches(Product product) =>
      (brands.isEmpty || brands.contains(product.brand)) &&
      (min == null || product.price >= min!) &&
      (max == null || product.price <= max!) &&
      (!availableOnly || product.stock > 0) &&
      (!offersOnly || (product.hasOffer && product.stock > 0)) &&
      (!freeShippingOnly || product.freeShipping);

  List<Product> apply(Iterable<Product> source) {
    final result = source.where(matches).toList();
    result.sort((a, b) {
      final stockCmp = (b.stock > 0 ? 1 : 0).compareTo(a.stock > 0 ? 1 : 0);
      if (stockCmp != 0) return stockCmp;
      return switch (sort) {
        _ProductSort.priceAsc => a.price.compareTo(b.price),
        _ProductSort.priceDesc => b.price.compareTo(a.price),
        _ProductSort.discount => b.effectiveDiscount.compareTo(a.effectiveDiscount),
        _ProductSort.featured => 0,
      };
    });
    return result;
  }
}

class _FilterSheet extends StatefulWidget {
  const _FilterSheet({required this.initial, required this.brands});
  final _Filters initial;
  final List<String> brands;

  @override
  State<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<_FilterSheet> {
  final _form = GlobalKey<FormState>();
  late final _min = TextEditingController(text: widget.initial.min?.toString());
  late final _max = TextEditingController(text: widget.initial.max?.toString());
  late final _selected = {...widget.initial.brands};
  late bool _available = widget.initial.availableOnly;
  late bool _offersOnly = widget.initial.offersOnly;
  late bool _freeShipping = widget.initial.freeShippingOnly;
  late _ProductSort _sort = widget.initial.sort;

  static const _priceRanges = <(String, num?, num?)>[
    ('Hasta S/ 100', null, 100),
    ('S/ 100 – S/ 500', 100, 500),
    ('Más de S/ 500', 500, null),
  ];

  num? _price(String text) => num.tryParse(text.trim().replaceAll(',', '.'));

  String? _validate(String? text) {
    if (text == null || text.trim().isEmpty) return null;
    final value = _price(text);
    return value == null || value < 0 || !value.isFinite
        ? 'Precio inválido'
        : null;
  }

  bool _matchesPreset(num? min, num? max) =>
      _price(_min.text) == min && _price(_max.text) == max;

  void _selectPreset(num? min, num? max) {
    setState(() {
      if (_matchesPreset(min, max)) {
        _min.clear();
        _max.clear();
      } else {
        _min.text = min?.toString() ?? '';
        _max.text = max?.toString() ?? '';
      }
    });
  }

  @override
  void dispose() {
    _min.dispose();
    _max.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: Form(
          key: _form,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 12, 6),
                child: Row(
                  children: [
                    const Expanded(child: _Heading('Filtros')),
                    TextButton(
                      onPressed: () => Navigator.pop(context, const _Filters()),
                      child: const Text('Limpiar'),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1, color: _border),
              Flexible(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text(
                        'Ordenar por',
                        style: TextStyle(fontWeight: FontWeight.w800, color: _ink),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          for (final option in _ProductSort.values)
                            ChoiceChip(
                              label: Text(option.label),
                              selected: _sort == option,
                              selectedColor: const Color(0xffe0e7ff),
                              labelStyle: TextStyle(
                                color: _sort == option ? _navy : _ink,
                                fontWeight: _sort == option
                                    ? FontWeight.w800
                                    : FontWeight.w600,
                              ),
                              onSelected: (_) => setState(() => _sort = option),
                            ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Rango de precio',
                        style: TextStyle(fontWeight: FontWeight.w800, color: _ink),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          for (final (label, minVal, maxVal) in _priceRanges)
                            ChoiceChip(
                              label: Text(label),
                              selected: _matchesPreset(minVal, maxVal),
                              selectedColor: const Color(0xffe0e7ff),
                              onSelected: (_) => _selectPreset(minVal, maxVal),
                            ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(child: _priceField(_min, 'Precio mínimo')),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _priceField(
                              _max,
                              'Precio máximo',
                              validateRange: true,
                            ),
                          ),
                        ],
                      ),
                      if (widget.brands.isNotEmpty) ...[
                        const SizedBox(height: 16),
                        const Text(
                          'Marca',
                          style: TextStyle(fontWeight: FontWeight.w800, color: _ink),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 8,
                          runSpacing: 4,
                          children: [
                            for (final brand in widget.brands)
                              FilterChip(
                                label: Text(brand),
                                selected: _selected.contains(brand),
                                selectedColor: const Color(0xffe0e7ff),
                                onSelected: (selected) {
                                  setState(() {
                                    if (selected) {
                                      _selected.add(brand);
                                    } else {
                                      _selected.remove(brand);
                                    }
                                  });
                                },
                              ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 10),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Solo disponibles'),
                        value: _available,
                        onChanged: (value) => setState(() => _available = value),
                      ),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Envío gratis'),
                        value: _freeShipping,
                        onChanged: (value) => setState(() => _freeShipping = value),
                      ),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Solo ofertas'),
                        value: _offersOnly,
                        onChanged: (value) => setState(() => _offersOnly = value),
                      ),
                    ],
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 14),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(top: BorderSide(color: _border)),
                ),
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: _navy,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(46),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  onPressed: () {
                    if (!_form.currentState!.validate()) return;
                    Navigator.pop(
                      context,
                      _Filters(
                        brands: Set.unmodifiable(_selected),
                        min: _price(_min.text),
                        max: _price(_max.text),
                        availableOnly: _available,
                        offersOnly: _offersOnly,
                        freeShippingOnly: _freeShipping,
                        sort: _sort,
                      ),
                    );
                  },
                  child: const Text(
                    'Aplicar filtros',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _priceField(
    TextEditingController controller,
    String label, {
    bool validateRange = false,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(labelText: label, prefixText: 'S/ '),
      validator: (text) {
        final error = _validate(text);
        if (error != null || !validateRange) return error;
        final min = _price(_min.text);
        final max = _price(_max.text);
        return min != null && max != null && max < min
            ? 'Menor que el mínimo'
            : null;
      },
    );
  }
}

class _ProductScreen extends StatefulWidget {
  const _ProductScreen({required this.product, required this.cart});
  final Product product;
  final _Cart cart;

  @override
  State<_ProductScreen> createState() => _ProductScreenState();
}

class _ProductScreenState extends State<_ProductScreen> {
  int _imageIndex = 0;
  int _quantity = 1;

  @override
  Widget build(BuildContext context) {
    final cart = widget.cart;
    return ListenableBuilder(
      listenable: cart,
      builder: (context, _) {
        final product = cart.productFor(widget.product.id) ?? widget.product;
        final stock = cart.stockFor(product.id);
        final remaining = stock - cart.quantityFor(product.id);
        final quantity = remaining > 0 ? _quantity.clamp(1, remaining) : 1;
        final String availability = stock > 0 ? '$stock en stock' : 'Agotado';
        return Scaffold(
          appBar: AppBar(title: const Text('Detalle del producto')),
          floatingActionButton: _CartButton(cart: cart),
          bottomNavigationBar: Material(
            color: Colors.white,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 8, 18, 8),
                child: FilledButton.icon(
                  onPressed: remaining > 0 && !cart.busy
                      ? () => _addToCart(context, cart, product, quantity)
                      : null,
                  icon: const Icon(Icons.add_shopping_cart_rounded),
                  label: const Text('Agregar al carrito'),
                ),
              ),
            ),
          ),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(18, 14, 18, 96),
            children: [
              SizedBox(
                height: 252,
                child: product.images.isEmpty
                    ? _ProductImage(uri: null, outOfStock: product.stock <= 0)
                    : PageView.builder(
                        onPageChanged: (index) =>
                            setState(() => _imageIndex = index),
                        itemCount: product.images.length,
                        itemBuilder: (context, index) => Stack(
                          fit: StackFit.expand,
                          children: [
                            _ProductImage(
                              uri: product.images[index],
                              resolution: 840,
                              background: Colors.white,
                              outOfStock: product.stock <= 0,
                            ),
                            Positioned(
                              right: 8,
                              top: 8,
                              child: IconButton.filledTonal(
                                tooltip: 'Ampliar foto',
                                icon: const Icon(Icons.zoom_in),
                                onPressed: () => Navigator.push(
                                  context,
                                  MaterialPageRoute<void>(
                                    builder: (_) => _GalleryScreen(
                                      images: product.images,
                                      initial: index,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
              ),
              if (product.images.length > 1)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    '${_imageIndex + 1} / ${product.images.length}',
                    textAlign: TextAlign.center,
                  ),
                ),
              const SizedBox(height: 20),
              if (product.hasOffer || product.freeShipping || product.isLowStock) ...[
                _ProductTags(product: product),
                const SizedBox(height: 10),
              ],
              if ([
                product.category,
                product.brand,
                product.sku,
              ].any((value) => value?.isNotEmpty == true))
                Text(
                  [
                    if (product.category case final category?
                        when category.isNotEmpty)
                      category,
                    if (product.brand case final brand? when brand.isNotEmpty)
                      brand,
                    if (product.sku case final sku? when sku.isNotEmpty)
                      'SKU $sku',
                  ].join(' · '),
                  style: const TextStyle(color: _muted),
                ),
              _Heading(product.name),
              const SizedBox(height: 8),
              Wrap(
                spacing: 10,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    product.priceLabel,
                    style: TextStyle(
                      color: product.hasOffer ? _red : _navy,
                      fontSize: 28,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  if (product.regularPriceLabel case final oldPrice?)
                    Text(
                      oldPrice,
                      style: const TextStyle(
                        color: _muted,
                        fontSize: 16,
                        decoration: TextDecoration.lineThrough,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: product.freeShipping
                      ? const Color(0xffecfdf5)
                      : product.shippingCost > 0
                      ? const Color(0xfffffbeb)
                      : const Color(0xfff8fafc),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: product.freeShipping
                        ? const Color(0xffa7f3d0)
                        : product.shippingCost > 0
                        ? const Color(0xfffde68a)
                        : _border,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.local_shipping_outlined,
                      size: 18,
                      color: product.freeShipping
                          ? const Color(0xff065f46)
                          : product.shippingCost > 0
                          ? const Color(0xff92400e)
                          : _muted,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        product.freeShipping
                            ? 'Envío gratis incluido'
                            : product.shippingCost > 0
                            ? 'Costo de envío: ${soles(product.shippingCost)}'
                            : 'Envío calculado según destino',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: product.freeShipping
                              ? const Color(0xff065f46)
                              : product.shippingCost > 0
                              ? const Color(0xff92400e)
                              : _muted,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Text(
                product.isLowStock
                    ? 'Stock limitado: quedan ${product.stock} ${product.stock == 1 ? 'unidad' : 'unidades'} disponibles'
                    : availability,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: product.stock <= 0 || product.isLowStock
                      ? const Color(0xff92400e)
                      : const Color(0xff047857),
                ),
              ),
              const SizedBox(height: 12),
              if (remaining > 0)
                Align(
                  alignment: Alignment.centerLeft,
                  child: _Quantity(
                    value: quantity,
                    onMinus: quantity > 1
                        ? () => setState(() => _quantity = quantity - 1)
                        : null,
                    onPlus: quantity < remaining
                        ? () => setState(() => _quantity = quantity + 1)
                        : null,
                  ),
                ),
              if (stock > 0 && remaining <= 0)
                const Text('Ya agregaste todas las unidades disponibles.'),
              if (product.description case final description?
                  when description.trim().isNotEmpty) ...[
                const SizedBox(height: 22),
                const _Heading('Descripción'),
                const SizedBox(height: 8),
                Text(description),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _Cart extends ChangeNotifier {
  _Cart(this.session) {
    session?.addListener(_onSession);
    _onSession();
  }

  final ShopSession? session;
  Map<int, Product> _products = {};
  final Map<int, ({Product product, int quantity})> _lines = {};
  Object? _userId;
  int _generation = 0;
  bool busy = false;
  String? error;

  int get count =>
      _lines.values.fold(0, (count, line) => count + line.quantity);
  num get subtotal => _lines.values.fold<num>(
    0,
    (total, line) => total + priceFor(line.product) * line.quantity,
  );
  num get shippingTotal => _lines.values.fold<num>(
    0,
    (total, line) {
      final product = _products[line.product.id] ?? line.product;
      return product.freeShipping ? total : total + product.shippingCost;
    },
  );
  Iterable<({Product product, int quantity})> get lines => _lines.values;
  List<Map<String, int>> get requestItems => [
    for (final line in lines)
      {'productId': line.product.id, 'quantity': line.quantity},
  ];
  bool get valid =>
      count > 0 &&
      lines.every((line) => line.quantity <= stockFor(line.product.id));
  int quantityFor(int id) => _lines[id]?.quantity ?? 0;
  Product? productFor(int id) => _products[id];
  int stockFor(int id) => productFor(id)?.stock ?? 0;
  num priceFor(Product product) =>
      _products[product.id]?.price ?? product.price;

  void updateCatalog(List<Product> products) {
    _products = {for (final product in products) product.id: product};
    notifyListeners();
  }

  void _onSession() {
    final id = session?.profile?['id'];
    if (_userId == id) return;
    final guestItems = _userId == null ? requestItems : <Map<String, int>>[];
    _userId = id;
    _generation++;
    busy = false;
    error = null;
    if (guestItems.isEmpty) _lines.clear();
    if (id == null) {
      notifyListeners();
    } else {
      sync(guestItems: guestItems);
    }
  }

  Future<void> sync({List<Map<String, int>> guestItems = const []}) async {
    if (_userId == null || busy) return;
    await _remote(
      guestItems.isEmpty ? '/carrito' : '/carrito/fusionar',
      method: guestItems.isEmpty ? 'GET' : 'POST',
      data: guestItems.isEmpty ? null : guestItems,
    );
  }

  Future<bool> setQuantity(Product product, int quantity) async {
    if (busy) return false;
    final current = quantityFor(product.id);
    if (quantity > current && quantity > stockFor(product.id)) return false;
    if (_userId != null) {
      return _remote(
        '/carrito/items',
        method: 'PUT',
        data: {'productId': product.id, 'quantity': quantity},
      );
    }
    if (quantity <= 0) {
      _lines.remove(product.id);
    } else {
      _lines[product.id] = (product: product, quantity: quantity);
    }
    notifyListeners();
    return true;
  }

  Future<bool> _remote(
    String path, {
    required String method,
    Object? data,
  }) async {
    final generation = _generation;
    busy = true;
    error = null;
    notifyListeners();
    try {
      final result = await session!.request(path, method: method, data: data);
      if (generation != _generation) return false;
      final remote = <int, ({Product product, int quantity})>{};
      for (final row in records(result['items'])) {
        final id = row['productId'] as int;
        final image = row['imageUrl'] as String?;
        final product =
            _products[id] ??
            Product(
              id: id,
              name: row['name'] as String,
              price: row['unitPrice'] as num,
              stock: row['stock'] as int,
              images: [
                if (image != null && image.isNotEmpty)
                  session!.api.origin.resolve(image),
              ],
            );
        remote[id] = (product: product, quantity: row['quantity'] as int);
      }
      _lines
        ..clear()
        ..addAll(remote);
      return true;
    } catch (failure) {
      if (generation == _generation) {
        error = operationError(failure, 'No se pudo sincronizar el carrito.');
      }
      return false;
    } finally {
      if (generation == _generation) {
        busy = false;
        notifyListeners();
      }
    }
  }

  void completeOrder() {
    _lines.clear();
    notifyListeners();
  }

  @override
  void dispose() {
    _generation++;
    session?.removeListener(_onSession);
    super.dispose();
  }
}

class _CartButton extends StatelessWidget {
  const _CartButton({required this.cart});
  final _Cart cart;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: cart,
      builder: (context, _) => FloatingActionButton(
        tooltip: 'Abrir carrito',
        backgroundColor: _red,
        foregroundColor: Colors.white,
        onPressed: () {
          if (cart.error == null) cart.sync();
          showModalBottomSheet<void>(
            context: context,
            isScrollControlled: true,
            useSafeArea: true,
            showDragHandle: true,
            builder: (_) => _CartSheet(cart: cart),
          );
        },
        child: ExcludeSemantics(
          child: Badge.count(
            count: cart.count,
            isLabelVisible: cart.count > 0,
            backgroundColor: _ink,
            child: const Icon(Icons.shopping_cart_outlined),
          ),
        ),
      ),
    );
  }
}

class _CartSheet extends StatelessWidget {
  const _CartSheet({required this.cart});
  final _Cart cart;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: FractionallySizedBox(
        heightFactor: .72,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
          child: ListenableBuilder(
            listenable: cart,
            builder: (context, _) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Expanded(child: _Heading('Tu carrito')),
                    IconButton(
                      tooltip: 'Cerrar carrito',
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close),
                    ),
                  ],
                ),
                if (cart.busy) const LinearProgressIndicator(),
                if (cart.error case final error?)
                  ListTile(
                    title: Text(error),
                    trailing: TextButton(
                      onPressed: cart.sync,
                      child: const Text('Reintentar'),
                    ),
                  ),
                if (cart.count == 0)
                  const Expanded(
                    child: Center(child: Text('Tu carrito está vacío.')),
                  )
                else ...[
                  Expanded(
                    child: ListView(
                      children: [
                        for (final line in cart.lines)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                SizedBox(
                                  width: 56,
                                  height: 56,
                                  child: _ProductImage(uri: line.product.image),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        line.product.name,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      Text(soles(cart.priceFor(line.product))),
                                      if (line.quantity >
                                          cart.stockFor(line.product.id))
                                        const Text(
                                          'Cantidad superior al stock disponible',
                                          style: TextStyle(color: _red),
                                        ),
                                      _Quantity(
                                        value: line.quantity,
                                        onMinus: line.quantity > 1
                                            ? () => cart.setQuantity(
                                                line.product,
                                                line.quantity - 1,
                                              )
                                            : null,
                                        onPlus:
                                            line.quantity <
                                                cart.stockFor(line.product.id)
                                            ? () => cart.setQuantity(
                                                line.product,
                                                line.quantity + 1,
                                              )
                                            : null,
                                      ),
                                    ],
                                  ),
                                ),
                                IconButton(
                                  tooltip: 'Quitar ${line.product.name}',
                                  onPressed: () =>
                                      cart.setQuantity(line.product, 0),
                                  icon: const Icon(Icons.delete_outline),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                  const Divider(),
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Text(
                      'Subtotal   ${soles(cart.subtotal)}',
                      style: const TextStyle(
                        color: _ink,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  if (cart.session != null)
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed:
                            !cart.valid || cart.busy || cart.error != null
                            ? null
                            : () => Navigator.of(context).pushReplacement(
                                MaterialPageRoute<void>(
                                  builder: (_) => _CheckoutScreen(cart: cart),
                                ),
                              ),
                        child: const Text('Ir al pago'),
                      ),
                    ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Quantity extends StatelessWidget {
  const _Quantity({
    required this.value,
    required this.onMinus,
    required this.onPlus,
  });
  final int value;
  final VoidCallback? onMinus;
  final VoidCallback? onPlus;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          tooltip: 'Restar una unidad',
          onPressed: onMinus,
          icon: const Icon(Icons.remove_circle_outline),
        ),
        Text('$value', semanticsLabel: '$value unidades'),
        IconButton(
          tooltip: 'Sumar una unidad',
          onPressed: onPlus,
          icon: const Icon(Icons.add_circle_outline),
        ),
      ],
    );
  }
}
