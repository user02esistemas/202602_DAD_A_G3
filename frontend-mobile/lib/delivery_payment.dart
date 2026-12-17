part of 'store_app.dart';

class _ManualCard {
  const _ManualCard(this.holder, this.lastFour, this.month, this.year);

  static _ManualCard? fromProfile(Map<String, dynamic>? profile) {
    final card = profile?['card'];
    if (card is! Map<String, dynamic>) return null;
    return _ManualCard(card['holder'] as String, card['lastFour'] as String,
      card['expiryMonth'] as int, card['expiryYear'] as int);
  }

  final String holder;
  final String lastFour;
  final int month;
  final int year;

  String get expiry => '${month.toString().padLeft(2, '0')}/${(year % 100).toString().padLeft(2, '0')}';

  Map<String, dynamic> toJson() => {
    'holder': holder,
    'lastFour': lastFour,
    'expiryMonth': month,
    'expiryYear': year,
  };
}

class _DemoCardPreview extends StatefulWidget {
  const _DemoCardPreview({required this.card});
  final _ManualCard card;

  @override
  State<_DemoCardPreview> createState() => _DemoCardPreviewState();
}

class _DemoCardPreviewState extends State<_DemoCardPreview> {
  bool _back = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => setState(() => _back = !_back),
      child: Semantics(
        button: true,
        label: 'Voltear tarjeta de demostración',
        child: TweenAnimationBuilder<double>(
          tween: Tween(end: _back ? math.pi : 0),
          duration: const Duration(milliseconds: 340),
          curve: Curves.easeInOut,
          builder: (context, angle, _) {
            final rear = angle > math.pi / 2;
            return Transform(
              alignment: Alignment.center,
              transform: Matrix4.identity()
                ..setEntry(3, 2, .0016)
                ..rotateY(rear ? angle - math.pi : angle),
              child: Container(
                width: double.infinity,
                constraints: const BoxConstraints(minHeight: 160),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(17),
                  gradient: const LinearGradient(colors: [_ink, Color(0xff393b50)]),
                ),
                child: DefaultTextStyle(
                  style: const TextStyle(color: Colors.white),
                  child: rear
                    ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const SizedBox(height: 8),
                        Container(height: 26, color: Colors.black54),
                        const SizedBox(height: 13),
                        const Text('Código de seguridad   •••'),
                        const SizedBox(height: 9),
                        const Text('TARJETA DE DEMOSTRACIÓN'),
                      ])
                    : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Text('TARJETA', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
                        const SizedBox(height: 8),
                        Container(width: 33, height: 24, decoration: BoxDecoration(
                          color: const Color(0xfff59e0b), borderRadius: BorderRadius.circular(5),
                        )),
                        const SizedBox(height: 14),
                        Text('••••  ••••  ••••  ${widget.card.lastFour}',
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 21)),
                        const SizedBox(height: 12),
                        Row(children: [
                          Expanded(child: Text(widget.card.holder, maxLines: 1, overflow: TextOverflow.ellipsis)),
                          const SizedBox(width: 8),
                          Text(widget.card.expiry),
                        ]),
                      ]),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

Future<_ManualCard?> _editDemoCard(BuildContext context, [_ManualCard? existing]) =>
    showModalBottomSheet<_ManualCard>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => _CardForm(existing: existing),
    );

class _CardForm extends StatefulWidget {
  const _CardForm({this.existing});
  final _ManualCard? existing;

  @override
  State<_CardForm> createState() => _CardFormState();
}

class _CardFormState extends State<_CardForm> {
  final _form = GlobalKey<FormState>();
  late final _holder = TextEditingController(text: widget.existing?.holder);
  late final _cardNumber = TextEditingController(text: widget.existing?.lastFour);
  late final _expiry = TextEditingController(text: widget.existing?.expiry);
  final _cvv = TextEditingController();

  @override
  void dispose() {
    _holder.dispose();
    _cardNumber.dispose();
    _expiry.dispose();
    _cvv.dispose();
    super.dispose();
  }

  String _digitsOnly(String text) => text.replaceAll(RegExp(r'\D'), '');

  (int, int)? _expiryParts() {
    final match = RegExp(r'^(0[1-9]|1[0-2])[/ ]?([0-9]{2})$').firstMatch(_expiry.text.trim());
    if (match == null) return null;
    final month = int.parse(match[1]!);
    final year = 2000 + int.parse(match[2]!);
    final now = DateTime.now();
    if (year < now.year || (year == now.year && month < now.month)) return null;
    return (month, year);
  }

  void _onExpiryChanged(String value) {
    final digits = _digitsOnly(value);
    if (digits.length >= 3 && !value.contains('/')) {
      final formatted = '${digits.substring(0, 2)}/${digits.substring(2, math.min(4, digits.length))}';
      _expiry.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    }
  }

  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    child: SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(18, 20, 18, 18 + MediaQuery.viewInsetsOf(context).bottom),
      child: Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _Heading(widget.existing == null ? 'Agregar tarjeta' : 'Editar tarjeta'),
            const SizedBox(height: 8),
            const Text('Tarjeta de demostración (opcional). Ingresa los 16 dígitos y el CVV de prueba; solo se guardarán los últimos 4 dígitos.'),
            const SizedBox(height: 14),
            TextFormField(controller: _holder, maxLength: 80,
              decoration: const InputDecoration(labelText: 'Titular'),
              validator: (value) => value?.trim().isNotEmpty == true ? null : 'Ingresa el nombre.'),
            const SizedBox(height: 8),
            TextFormField(
              controller: _cardNumber,
              maxLength: 19,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: widget.existing == null
                    ? 'Número de tarjeta (16 dígitos)'
                    : 'Número de tarjeta (16 dígitos o últimos 4)',
              ),
              validator: (value) {
                final digits = _digitsOnly(value ?? '');
                if (widget.existing == null) {
                  return digits.length == 16 ? null : 'Ingresa los 16 dígitos.';
                }
                return (digits.length == 4 || digits.length == 16)
                    ? null
                    : 'Ingresa 4 o 16 dígitos.';
              },
            ),
            const SizedBox(height: 8),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _expiry,
                    maxLength: 5,
                    keyboardType: TextInputType.number,
                    onChanged: _onExpiryChanged,
                    decoration: const InputDecoration(labelText: 'Vencimiento (MM/AA)'),
                    validator: (_) => _expiryParts() == null ? 'Vencimiento inválido.' : null,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextFormField(
                    controller: _cvv,
                    maxLength: 4,
                    obscureText: true,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      labelText: widget.existing == null ? 'CVV' : 'CVV (opcional)',
                    ),
                    validator: (value) {
                      final cvvDigits = _digitsOnly(value ?? '');
                      final cardDigits = _digitsOnly(_cardNumber.text);
                      final changedCard = widget.existing == null ||
                          cardDigits != widget.existing!.lastFour;
                      if (changedCard || cvvDigits.isNotEmpty) {
                        return (cvvDigits.length == 3 || cvvDigits.length == 4)
                            ? null
                            : '3 o 4 dígitos.';
                      }
                      return null;
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            FilledButton(onPressed: () {
              if (!_form.currentState!.validate()) return;
              final digits = _digitsOnly(_cardNumber.text);
              final lastFour = digits.substring(digits.length - 4);
              final (month, year) = _expiryParts()!;
              Navigator.pop(context, _ManualCard(_holder.text.trim(), lastFour, month, year));
            }, child: const Text('Guardar tarjeta')),
          ],
        ),
      ),
    ),
  );
}

class _DemoCardScreen extends StatefulWidget {
  const _DemoCardScreen({required this.session});
  final ShopSession session;

  @override
  State<_DemoCardScreen> createState() => _DemoCardScreenState();
}

class _DemoCardScreenState extends State<_DemoCardScreen> {
  bool _busy = false;
  String? _message;

  Future<void> _edit(_ManualCard? existing) async {
    final card = await _editDemoCard(context, existing);
    if (mounted && card != null) await _save(card);
  }

  Future<void> _save(_ManualCard? card) async {
    setState(() { _busy = true; _message = null; });
    try {
      await widget.session.saveDemoCard(card?.toJson());
      if (mounted) setState(() => _message = card == null ? 'Tarjeta eliminada.' : 'Tarjeta guardada.');
    } catch (error) {
      if (mounted) setState(() => _message = operationError(error, 'No se pudo actualizar la tarjeta.'));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final card = _ManualCard.fromProfile(widget.session.profile);
    return Scaffold(
      appBar: AppBar(title: const Text('Método de pago guardado')),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          if (card == null) ...[
            const Text('Aún no tienes una tarjeta vinculada. Puedes agregar una de forma opcional.'),
            const SizedBox(height: 12),
            FilledButton(onPressed: _busy ? null : () => _edit(null), child: const Text('Agregar tarjeta')),
          ] else ...[
            _DemoCardPreview(card: card),
            const SizedBox(height: 12),
            Wrap(spacing: 8, children: [
              OutlinedButton(onPressed: _busy ? null : () => _edit(card), child: const Text('Editar tarjeta')),
              TextButton(onPressed: _busy ? null : () => _save(null), child: const Text('Eliminar tarjeta')),
            ]),
          ],
          if (_message case final message?) Text(message),
        ],
      ),
    );
  }
}

class _DemoQr extends StatelessWidget {
  const _DemoQr({required this.method, required this.total});
  final String method;
  final num total;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      QrImageView(
        data:
            'PERUNEC-DEMO|${method.toUpperCase()}|PEN|${total.toStringAsFixed(2)}',
        size: 126,
        backgroundColor: Colors.white,
        semanticsLabel: 'Código QR de demostración',
      ),
      const Text('QR de demostración · sin cobro'),
    ],
  );
}

typedef _MapSelection = ({LatLng point, String? address});

class _DeliveryMap extends StatefulWidget {
  const _DeliveryMap({
    required this.session,
    required this.address,
    required this.city,
    this.current,
  });
  final ShopSession session;
  final String address;
  final String city;
  final LatLng? current;

  @override
  State<_DeliveryMap> createState() => _DeliveryMapState();
}

class _DeliveryMapState extends State<_DeliveryMap> {
  final _controller = MapController();
  late LatLng? _point = widget.current;
  String? _detectedAddress;
  List<Map<String, dynamic>> _matches = const [];
  bool _showMatches = false;
  bool _searching = false;
  bool _reversing = false;
  String? _message;

  @override
  void initState() {
    super.initState();
    if (widget.address.trim().isNotEmpty && widget.current == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _search();
      });
    }
  }

  Future<void> _search() async {
    if (_searching || widget.address.trim().isEmpty) return;
    setState(() {
      _searching = true;
      _message = null;
    });
    try {
      final query = Uri(
        path: '/ubicaciones/buscar',
        queryParameters: {'direccion': widget.address, 'ciudad': widget.city},
      );
      final matches = records(await widget.session.request(query.toString()));
      if (!mounted) return;
      setState(() {
        _matches = matches;
        _showMatches = matches.isNotEmpty;
        if (matches.isEmpty) {
          _message =
              'No hubo coincidencias. Acerca el mapa y toca el punto de entrega.';
        } else {
          final firstPoint = _location(matches.first);
          _point = firstPoint;
          _detectedAddress = null;
        }
      });
      if (matches.isNotEmpty) {
        _controller.move(_location(matches.first), 16);
      }
    } catch (error) {
      if (mounted) {
        setState(
          () => _message = operationError(
            error,
            'No se pudo buscar. Puedes marcar el punto en el mapa.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _searching = false);
    }
  }

  Future<void> _reverseGeocode(LatLng value) async {
    setState(() {
      _point = value;
      _showMatches = false;
      _reversing = true;
      _message = null;
    });
    try {
      final query = Uri(
        path: '/ubicaciones/inversa',
        queryParameters: {
          'lat': value.latitude.toString(),
          'lon': value.longitude.toString(),
        },
      );
      final response = await widget.session.request(query.toString());
      if (!mounted) return;
      if (response is Map<String, dynamic>) {
        final addr = (response['address'] as String?)?.trim();
        if (addr != null && addr.isNotEmpty) {
          setState(() => _detectedAddress = addr);
        }
      }
    } catch (_) {
      // Keep the tapped coordinates even if reverse lookup fails or rate-limits.
    } finally {
      if (mounted) setState(() => _reversing = false);
    }
  }

  LatLng _location(Map<String, dynamic> row) => LatLng(
    (row['latitude'] as num).toDouble(),
    (row['longitude'] as num).toDouble(),
  );

  bool _numberMatches(Map<String, dynamic> row) {
    final house = row['houseNumber'] as String? ?? '';
    return house.isNotEmpty &&
        RegExp(
          r'(^|\W)' + RegExp.escape(house) + r'(\W|$)',
        ).hasMatch(widget.address);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final point = _point;
    final cityLower = widget.city.toLowerCase();
    final center = (cityLower.contains('lima') ||
            cityLower.contains('miraflores') ||
            cityLower.contains('san isidro'))
        ? const LatLng(-12.0464, -77.0428)
        : (cityLower.contains('chiclayo') ||
                cityLower.contains('lambayeque') ||
                cityLower.contains('ferreñafe'))
        ? const LatLng(-6.7719, -79.8441)
        : const LatLng(-9.19, -75.0152);
    return Scaffold(
      appBar: AppBar(title: const Text('Ubicación de entrega')),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              child: Text(
                '${_detectedAddress ?? widget.address}, ${widget.city}',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            TextButton.icon(
              onPressed: _searching ? null : _search,
              icon: const Icon(Icons.search),
              label: Text(_searching ? 'Buscando…' : 'Buscar dirección'),
            ),
            if (_message case final message?)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: _OperationMessage(message),
              ),
            Expanded(
              child: Stack(
                children: [
                  FlutterMap(
                    mapController: _controller,
                    options: MapOptions(
                      initialCenter: point ?? center,
                      initialZoom: point != null
                          ? 17
                          : (center.latitude != -9.19 ? 14 : 6),
                      onTap: (_, value) => _reverseGeocode(value),
                    ),
                    children: [
                      TileLayer(
                        urlTemplate:
                            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'pe.perunec.perunec_store',
                        maxNativeZoom: 19,
                      ),
                      if (point != null)
                        MarkerLayer(
                          markers: [
                            Marker(
                              point: point,
                              width: 40,
                              height: 40,
                              alignment: Alignment.topCenter,
                              child: const Icon(
                                Icons.location_on,
                                color: _red,
                                size: 40,
                              ),
                            ),
                          ],
                        ),
                      SimpleAttributionLayer(
                        builder: (_) => const Text('© OpenStreetMap'),
                      ),
                    ],
                  ),
                  if (_showMatches && _matches.isNotEmpty)
                    Positioned(
                      top: 8,
                      left: 12,
                      right: 12,
                      child: Material(
                        elevation: 8,
                        borderRadius: BorderRadius.circular(14),
                        color: Colors.white,
                        clipBehavior: Clip.antiAlias,
                        child: Container(
                          decoration: BoxDecoration(
                            border: Border.all(color: _border),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Padding(
                                padding: const EdgeInsets.fromLTRB(14, 6, 4, 2),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        'Sugerencias (${_matches.length})',
                                        style: const TextStyle(
                                          color: _navy,
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    IconButton(
                                      visualDensity: VisualDensity.compact,
                                      tooltip: 'Ocultar sugerencias',
                                      icon: const Icon(Icons.close, size: 18),
                                      onPressed: () =>
                                          setState(() => _showMatches = false),
                                    ),
                                  ],
                                ),
                              ),
                              const Divider(height: 1, color: _border),
                              ConstrainedBox(
                                constraints: const BoxConstraints(maxHeight: 220),
                                child: ListView.separated(
                                  shrinkWrap: true,
                                  padding: EdgeInsets.zero,
                                  itemCount: _matches.length,
                                  separatorBuilder: (_, _) =>
                                      const Divider(height: 1, color: _border),
                                  itemBuilder: (context, index) {
                                    final match = _matches[index];
                                    final target = _location(match);
                                    return ListTile(
                                      dense: true,
                                      selected: point == target,
                                      leading: const Icon(
                                        Icons.place_outlined,
                                        color: _navy,
                                      ),
                                      title: Text(
                                        match['label'] as String,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      subtitle: Text(
                                        _numberMatches(match)
                                            ? 'Numeración coincide · revisa el pin'
                                            : 'Ubicación aproximada · ajusta el pin',
                                        style: const TextStyle(fontSize: 11.5),
                                      ),
                                      onTap: () {
                                        setState(() {
                                          _point = target;
                                          _detectedAddress = null;
                                          _showMatches = false;
                                        });
                                        _controller.move(target, 18);
                                      },
                                    );
                                  },
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    )
                  else if (_matches.isNotEmpty)
                    Positioned(
                      top: 8,
                      right: 12,
                      child: ActionChip(
                        backgroundColor: Colors.white,
                        side: const BorderSide(color: _border),
                        avatar: const Icon(Icons.list_rounded, size: 16, color: _navy),
                        label: Text(
                          'Ver opciones (${_matches.length})',
                          style: const TextStyle(
                            color: _navy,
                            fontWeight: FontWeight.w700,
                            fontSize: 12,
                          ),
                        ),
                        onPressed: () => setState(() => _showMatches = true),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 8, 14, 4),
              child: Text(
                point == null
                    ? 'Toca el mapa para elegir el punto exacto.'
                    : _reversing
                    ? '${point.latitude.toStringAsFixed(6)}, ${point.longitude.toStringAsFixed(6)} · Consultando calle…'
                    : '${point.latitude.toStringAsFixed(6)}, ${point.longitude.toStringAsFixed(6)} · Toca para ajustar',
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
              child: FilledButton(
                onPressed: point == null
                    ? null
                    : () => Navigator.pop(
                        context,
                        (point: point, address: _detectedAddress),
                      ),
                child: const Text('Confirmar punto de entrega'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
