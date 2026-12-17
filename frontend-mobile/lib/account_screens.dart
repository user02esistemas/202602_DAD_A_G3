part of 'store_app.dart';

class _ProfileScreen extends StatelessWidget {
  const _ProfileScreen({this.session});
  final ShopSession? session;

  @override
  Widget build(BuildContext context) {
    final shop = session;
    return Scaffold(
      appBar: AppBar(title: const Text('Mi perfil')),
      body: shop == null
          ? const _SectionMessage(
              icon: Icons.person_outline,
              title: 'Modo invitado',
              message: 'Explora el catálogo y arma tu carrito.',
            )
          : ListenableBuilder(
              listenable: shop,
              builder: (context, _) {
                final profile = shop.profile;
                if (shop.restoring) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (profile == null) {
                  return _SectionMessage(
                    icon: Icons.person_outline,
                    title: 'Modo invitado',
                    message:
                        'Ingresa para consultar tus compras y direcciones.',
                    action: 'Iniciar sesión',
                    onPressed: () => _openLogin(context, shop),
                  );
                }
                return ListView(
                  padding: const EdgeInsets.all(18),
                  children: [
                    _Heading('${profile['firstName']} ${profile['lastName']}'),
                    Text(profile['email'] as String),
                    const SizedBox(height: 12),
                    ListTile(
                      leading: const Icon(Icons.manage_accounts_outlined),
                      title: const Text('Datos personales y dirección'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute<void>(
                          builder: (_) => _EditProfile(session: shop),
                        ),
                      ),
                    ),
                    ListTile(
                      leading: const Icon(Icons.credit_card_outlined),
                      title: const Text('Mis tarjetas'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute<void>(
                          builder: (_) => _DemoCardScreen(session: shop),
                        ),
                      ),
                    ),
                    ListTile(
                      leading: const Icon(Icons.inventory_2_outlined),
                      title: const Text('Mis compras y seguimiento'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute<void>(
                          builder: (_) => _CustomerRecords(session: shop),
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: () => _confirmSignOut(context, shop),
                      child: const Text('Cerrar sesión'),
                    ),
                  ],
                );
              },
            ),
    );
  }
}

Future<bool> _askSignOutConfirmation(BuildContext context) async {
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: const Text('Cerrar sesión'),
      content: const Text('¿Seguro que deseas cerrar sesión?'),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(dialogContext, false),
          child: const Text('Cancelar'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: _red,
            foregroundColor: Colors.white,
          ),
          onPressed: () => Navigator.pop(dialogContext, true),
          child: const Text('Sí, cerrar sesión'),
        ),
      ],
    ),
  );
  return confirmed == true;
}

Future<bool> _confirmSignOut(BuildContext context, ShopSession session) async {
  if (!await _askSignOutConfirmation(context)) return false;
  await session.signOut();
  return true;
}

Future<bool?> _openLogin(
  BuildContext context,
  ShopSession session, {
  bool register = false,
}) => Navigator.push<bool>(
  context,
  MaterialPageRoute<bool>(
    builder: (_) => _LoginScreen(session: session, initialRegister: register),
  ),
);

enum _Input {
  firstName('Nombre', 'firstName'),
  lastName('Apellidos', 'lastName'),
  email('Correo', 'email', TextInputType.emailAddress),
  password('Contraseña', 'password'),
  phone('Celular', 'phone', TextInputType.phone),
  dni('DNI', 'dni', TextInputType.number),
  city('Ciudad de entrega', 'shippingCity'),
  address('Dirección y referencia', 'shippingAddress');

  const _Input(this.label, this.key, [this.keyboard = TextInputType.text]);
  final String label;
  final String key;
  final TextInputType keyboard;
}

class _Fields {
  _Fields([Map<String, dynamic> initial = const {}])
    : controls = {
        for (final field in _Input.values)
          field: TextEditingController(text: initial[field.key] as String?),
      };

  final key = GlobalKey<FormState>();
  final Map<_Input, TextEditingController> controls;
  String text(_Input field) => controls[field]!.text.trim();
  Map<String, String> data(Iterable<_Input> fields) => {
    for (final field in fields)
      field.key: field == _Input.password ? controls[field]!.text : text(field),
  };

  void dispose() {
    for (final control in controls.values) {
      control.dispose();
    }
  }

  Widget field(
    _Input input, {
    bool optional = false,
    ValueChanged<String>? changed,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: TextFormField(
      controller: controls[input],
      obscureText: input == _Input.password,
      keyboardType: input.keyboard,
      onChanged: changed,
      decoration: InputDecoration(labelText: input.label),
      validator: (text) {
        final value = text?.trim() ?? '';
        if (value.isEmpty) return optional ? null : 'Completa este campo.';
        if (input == _Input.email &&
            !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(value)) {
          return 'Ingresa un correo válido.';
        }
        if (input == _Input.phone && !RegExp(r'^\d{9}$').hasMatch(value)) {
          return 'Ingresa 9 dígitos.';
        }
        if (input == _Input.dni && !RegExp(r'^\d{8}$').hasMatch(value)) {
          return 'Ingresa 8 dígitos.';
        }
        return null;
      },
    ),
  );
}

class _LoginScreen extends StatefulWidget {
  const _LoginScreen({required this.session, this.initialRegister = false});
  final ShopSession session;
  final bool initialRegister;

  @override
  State<_LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<_LoginScreen> {
  final _fields = _Fields();
  late bool _register = widget.initialRegister;
  bool _saving = false;
  String? _error;
  String? _googleCode;
  bool _waitingForBrowser = false;

  @override
  void dispose() {
    _fields.dispose();
    super.dispose();
  }

  Future<void> _google() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      const nativeGoogle = bool.fromEnvironment('GOOGLE_NATIVE_ENABLED');
      _waitingForBrowser = !nativeGoogle;
      final loggedIn = nativeGoogle
          ? await widget.session.signInWithGoogle()
          : await widget.session.signInWithBrowser(
              (code) { if (mounted) setState(() => _googleCode = code); },
              () => mounted && _waitingForBrowser,
            );
      if (mounted && loggedIn) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = operationError(
            error,
            'No se pudo iniciar sesión con Google.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
    if (mounted) setState(() { _googleCode = null; _waitingForBrowser = false; });
  }

  Future<void> _submit(List<_Input> fields) async {
    if (!_fields.key.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.session.signIn(_fields.data(fields), register: _register);
      if (mounted) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = operationError(
            error,
            _register
                ? 'No se pudo crear la cuenta. Revisa los datos.'
                : 'No se pudo iniciar sesión.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final fields = [
      if (_register) ...[
        _Input.firstName,
        _Input.lastName,
        _Input.phone,
        _Input.dni,
      ],
      _Input.email,
      _Input.password,
    ];
    return Scaffold(
      appBar: AppBar(
        title: Text(_register ? 'Crear cuenta' : 'Iniciar sesión'),
      ),
      body: Form(
        key: _fields.key,
        child: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            for (final field in fields) _fields.field(field),
            if (_error case final error?) _OperationMessage(error),
            FilledButton(
              onPressed: _saving ? null : () => _submit(fields),
              child: Text(_register ? 'Registrarme' : 'Ingresar'),
            ),
            if (!_register) ...[
              const SizedBox(height: 10),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: _ink,
                  minimumSize: const Size.fromHeight(48),
                  side: const BorderSide(color: Color(0xff747775)),
                ),
                onPressed: _saving ? null : _google,
                icon: Image.asset(
                  'assets/google-sign-in.png',
                  width: 22,
                  height: 22,
                  excludeFromSemantics: true,
                ),
                label: const Text('Continuar con Google'),
              ),
            ],
            if (_googleCode case final code?) ...[
              Text('Completa el acceso en el navegador. Código $code.'),
              TextButton(onPressed: () => setState(() => _waitingForBrowser = false), child: const Text('Cancelar')),
            ],
            TextButton(
              onPressed: _saving
                  ? null
                  : () => setState(() {
                      _register = !_register;
                      _error = null;
                    }),
              child: Text(
                _register ? 'Ya tengo una cuenta' : 'Crear una cuenta',
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EditProfile extends StatefulWidget {
  const _EditProfile({required this.session});
  final ShopSession session;

  @override
  State<_EditProfile> createState() => _EditProfileState();
}

class _EditProfileState extends State<_EditProfile> {
  late final _fields = _Fields(widget.session.profile!);
  bool _saving = false;
  String? _message;

  @override
  void dispose() {
    _fields.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_fields.key.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _message = null;
    });
    try {
      await widget.session.update(
        _fields.data([
          _Input.firstName,
          _Input.lastName,
          _Input.email,
          _Input.phone,
          _Input.dni,
          _Input.city,
          _Input.address,
        ]),
      );
      if (mounted) setState(() => _message = 'Cambios guardados.');
    } catch (error) {
      if (mounted) {
        setState(
          () => _message = operationError(
            error,
            'No se pudieron guardar los datos.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Datos personales y dirección')),
    body: Form(
      key: _fields.key,
      child: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          for (final field in [_Input.firstName, _Input.lastName, _Input.email])
            _fields.field(field),
          for (final field in [_Input.phone, _Input.dni])
            _fields.field(field, optional: true),
          const _Heading('Dirección guardada'),
          const SizedBox(height: 12),
          _CitySelector(
            city: _fields.text(_Input.city),
            onChanged: (value) => setState(() {
              _fields.controls[_Input.city]!.text = value;
            }),
          ),
          const SizedBox(height: 12),
          _fields.field(_Input.address, optional: true),
          if (_message case final message?) Text(message),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: const Text('Guardar cambios'),
          ),
        ],
      ),
    ),
  );
}

class _CitySelector extends StatelessWidget {
  const _CitySelector({required this.city, required this.onChanged, this.enabled = true});

  static const departments = <String, List<String>>{
    'Lambayeque': ['Chiclayo', 'Lambayeque', 'Ferreñafe'],
    'Lima': ['Lima', 'Miraflores', 'San Isidro'],
  };

  final String city;
  final ValueChanged<String> onChanged;
  final bool enabled;

  String _departmentFor(String value) {
    final normalized = value.trim().toLowerCase();
    for (final entry in departments.entries) {
      if (entry.value.any((c) => c.toLowerCase() == normalized)) {
        return entry.key;
      }
    }
    return 'Lambayeque';
  }

  @override
  Widget build(BuildContext context) {
    final department = _departmentFor(city);
    final options = departments[department]!;
    final selectedCity = options.firstWhere(
      (c) => c.toLowerCase() == city.trim().toLowerCase(),
      orElse: () => options.first,
    );
    return Row(
      children: [
        Expanded(
          child: DropdownButtonFormField<String>(
            initialValue: department,
            decoration: const InputDecoration(labelText: 'Departamento'),
            items: [
              for (final dep in departments.keys)
                DropdownMenuItem(value: dep, child: Text(dep)),
            ],
            onChanged: !enabled
                ? null
                : (dep) {
                    if (dep == null) return;
                    onChanged(departments[dep]!.first);
                  },
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: DropdownButtonFormField<String>(
            initialValue: selectedCity,
            decoration: const InputDecoration(labelText: 'Provincia / Distrito'),
            items: [
              for (final item in options)
                DropdownMenuItem(value: item, child: Text(item)),
            ],
            onChanged: !enabled
                ? null
                : (item) {
                    if (item != null) onChanged(item);
                  },
          ),
        ),
      ],
    );
  }
}

class _OperationMessage extends StatelessWidget {
  const _OperationMessage(this.message);
  final String message;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Text(message, style: const TextStyle(color: _red)),
  );
}

class _CheckoutScreen extends StatefulWidget {
  const _CheckoutScreen({required this.cart});
  final _Cart cart;

  @override
  State<_CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<_CheckoutScreen> {
  ShopSession get _session => widget.cart.session!;
  late final _fields = _Fields(_session.profile ?? const {});
  final _methods = const {
    'yape': 'Yape',
    'plin': 'Plin',
    'tarjeta': 'Tarjeta',
    'banco': 'PagoEfectivo / Transferencia',
  };
  String _method = 'yape';
  _ManualCard? _oneTimeCard;
  bool _useSavedCard = true;
  bool _saveCardToProfile = false;
  LatLng? _deliveryPoint;
  _ManualCard? get _savedCard => _ManualCard.fromProfile(_session.profile);
  bool get _usingSavedCard => _useSavedCard && _savedCard != null;
  _ManualCard? get _selectedCard => _usingSavedCard ? _savedCard : _oneTimeCard;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (_fields.text(_Input.city).isEmpty) {
      _fields.controls[_Input.city]!.text = 'Chiclayo';
    }
  }

  @override
  void dispose() {
    _fields.dispose();
    super.dispose();
  }

  Future<void> _signIn() async {
    final signedIn = await _openLogin(context, _session);
    if (!mounted || signedIn != true) return;
    for (final input in [_Input.city, _Input.address]) {
      final value = _session.profile?[input.key] as String? ?? '';
      _fields.controls[input]!.text =
          input == _Input.city && value.isEmpty ? 'Chiclayo' : value;
    }
    setState(() {});
  }

  Future<void> _locate() async {
    if (!_fields.key.currentState!.validate()) return;
    FocusManager.instance.primaryFocus?.unfocus();
    final confirmed = await Navigator.push<_MapSelection>(
      context,
      MaterialPageRoute<_MapSelection>(
        builder: (_) => _DeliveryMap(
          session: _session,
          address: _fields.text(_Input.address),
          city: _fields.text(_Input.city),
          current: _deliveryPoint,
        ),
      ),
    );
    if (mounted && confirmed != null) {
      setState(() {
        _deliveryPoint = confirmed.point;
        if (confirmed.address != null && confirmed.address!.trim().isNotEmpty) {
          _fields.controls[_Input.address]!.text = confirmed.address!.trim();
        }
      });
    }
  }

  Future<void> _confirm() async {
    final point = _deliveryPoint;
    if (point == null || (_method == 'tarjeta' && _selectedCard == null)) return;
    if (!_fields.key.currentState!.validate() ||
        !widget.cart.valid ||
        widget.cart.busy) {
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      if (_method == 'tarjeta' && !_usingSavedCard && _saveCardToProfile) {
        await _session.saveDemoCard(_oneTimeCard!.toJson());
      }
      final order =
          (await _session.request(
                '/pedidos/checkout',
                method: 'POST',
                data: {
                  'items': widget.cart.requestItems,
                  'paymentMethod': _method,
                  'shippingLatitude': point.latitude,
                  'shippingLongitude': point.longitude,
                  if (_method == 'tarjeta') ...{
                    'useSavedCard': _usingSavedCard,
                    if (!_usingSavedCard) 'demoCardLastFour': _oneTimeCard!.lastFour,
                  },
                  ..._fields.data([_Input.city, _Input.address]),
                },
              ))
              as Map<String, dynamic>;
      widget.cart.completeOrder();
      if (mounted) {
        Navigator.pushReplacement(
          context,
          MaterialPageRoute<void>(
            builder: (_) =>
                _OrderScreen(order: order, session: _session, confirmed: true),
          ),
        );
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = operationError(
            error,
            'No se pudo confirmar el pedido. Revisa Mis compras antes de reintentar.',
          );
        });
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Finalizar compra')),
    body: ListenableBuilder(
      listenable: Listenable.merge([_session, widget.cart]),
      builder: (context, _) {
        if (_session.restoring) {
          return const Center(child: CircularProgressIndicator());
        }
        if (!_session.signedIn) {
          return _SectionMessage(
            icon: Icons.person_outline,
            title: 'Inicia sesión para comprar',
            message: 'Vincularemos el carrito a tu cuenta.',
            action: 'Iniciar sesión',
            onPressed: _signIn,
          );
        }
        final cart = widget.cart;
        final cost = cart.shippingTotal;
        return Form(
          key: _fields.key,
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              const _Heading('Entrega'),
              const SizedBox(height: 12),
              _CitySelector(
                city: _fields.text(_Input.city),
                enabled: !_saving,
                onChanged: (value) => setState(() {
                  _fields.controls[_Input.city]!.text = value;
                  _deliveryPoint = null;
                }),
              ),
              const SizedBox(height: 12),
              _fields.field(
                _Input.address,
                changed: (_) => setState(() => _deliveryPoint = null),
              ),
              OutlinedButton.icon(
                onPressed: _saving ? null : _locate,
                icon: Icon(
                  _deliveryPoint == null
                      ? Icons.location_on_outlined
                      : Icons.check_circle_outline,
                ),
                label: Text(
                  _deliveryPoint == null
                      ? 'Ubicar entrega en el mapa'
                      : 'Punto confirmado · cambiar',
                ),
              ),
              const SizedBox(height: 16),
              const _Heading('Método de pago'),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _method,
                items: [
                  for (final method in _methods.entries)
                    DropdownMenuItem(
                      value: method.key,
                      child: Text(method.value),
                    ),
                ],
                onChanged: _saving
                    ? null
                    : (value) => setState(() => _method = value ?? _method),
              ),
              const SizedBox(height: 8),
              if (_method == 'tarjeta') ...[
                if (_savedCard != null)
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Usar mi tarjeta guardada'),
                    value: _usingSavedCard,
                    onChanged: _saving
                        ? null
                        : (value) => setState(() => _useSavedCard = value),
                  ),
                if (!_usingSavedCard) ...[
                  OutlinedButton(
                    onPressed: _saving ? null : () async {
                      final card = await _editDemoCard(context, _oneTimeCard);
                      if (mounted && card != null) setState(() => _oneTimeCard = card);
                    },
                    child: Text(_oneTimeCard == null ? 'Ingresar tarjeta de prueba' : 'Editar tarjeta de prueba'),
                  ),
                  if (_oneTimeCard != null)
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Guardar tarjeta en mi perfil (opcional)'),
                      value: _saveCardToProfile,
                      onChanged: _saving
                          ? null
                          : (value) => setState(() => _saveCardToProfile = value ?? false),
                    ),
                ],
                if (_selectedCard case final card?) ...[
                  const SizedBox(height: 8),
                  _DemoCardPreview(card: card),
                ],
              ] else if (_method == 'yape' || _method == 'plin')
                _DemoQr(method: _method, total: cart.subtotal + cost),
              const Text('Pago de demostración. No se realiza ningún cobro.'),
              const Divider(height: 32),
              Text('Productos  ${soles(cart.subtotal)}'),
              Text('Envío  ${soles(cost)}'),
              Text(
                'Total  ${soles(cart.subtotal + cost)}',
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 10),
              if (cart.busy) const LinearProgressIndicator(),
              if (cart.error case final error?) _OperationMessage(error),
              if (!cart.valid && !cart.busy)
                const _OperationMessage(
                  'Revisa las cantidades del carrito antes de confirmar.',
                ),
              if (_error case final error?) _OperationMessage(error),
              FilledButton(
                onPressed:
                    _saving ||
                        cart.busy || !cart.valid || _deliveryPoint == null || (_method == 'tarjeta' && _selectedCard == null)
                    ? null
                    : _confirm,
                child: Text(_saving ? 'Confirmando…' : 'Confirmar pedido'),
              ),
            ],
          ),
        );
      },
    ),
  );
}

class _CustomerRecords extends StatefulWidget {
  const _CustomerRecords({required this.session});
  final ShopSession session;

  @override
  State<_CustomerRecords> createState() => _CustomerRecordsState();
}

class _CustomerRecordsState extends State<_CustomerRecords> {
  late Future<List<Map<String, dynamic>>> _records = _load();

  Future<List<Map<String, dynamic>>> _load() async => records(await widget.session.request('/pedidos'));

  Future<void> _refresh() async {
    final request = _load();
    setState(() {
      _records = request;
    });
    try {
      await request;
    } catch (_) {
      /* The list reports the error. */
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Mis compras')),
    body: FutureBuilder<List<Map<String, dynamic>>>(
      future: _records,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return _SectionMessage(
            icon: Icons.sync_problem_outlined,
            title: 'No se pudo cargar',
            message: 'Revisa la conexión o vuelve a iniciar sesión.',
            action: 'Reintentar',
            onPressed: _refresh,
          );
        }
        final items = snapshot.requireData;
        return RefreshIndicator(
          onRefresh: _refresh,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(12),
            children: [
              if (items.isEmpty) const ListTile(title: Text('Aún no tienes compras.')),
              for (final item in items)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Material(
                    color: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: const BorderSide(color: _border),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () async {
                        await Navigator.push(
                          context,
                          MaterialPageRoute<void>(
                            builder: (_) => _OrderScreen(
                              order: item,
                              session: widget.session,
                            ),
                          ),
                        );
                        if (mounted) _refresh();
                      },
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    'Pedido #${item['id']}',
                                    style: const TextStyle(
                                      color: _ink,
                                      fontSize: 16,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                _OrderStatusPill(status: item['status']),
                              ],
                            ),
                            const SizedBox(height: 10),
                            _OrderMiniProgress(status: item['status']),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Text(
                                  _date(item['saleDate']),
                                  style: const TextStyle(
                                    color: _muted,
                                    fontSize: 13,
                                  ),
                                ),
                                const Spacer(),
                                Text(
                                  soles(item['totalAmount'] as num),
                                  style: const TextStyle(
                                    color: _ink,
                                    fontSize: 15,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                                const SizedBox(width: 4),
                                const Icon(
                                  Icons.chevron_right,
                                  size: 20,
                                  color: _muted,
                                ),
                              ],
                            ),
                            const Divider(height: 18),
                            Row(
                              children: [
                                if (item['receiptCode'] case final String code)
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      color: const Color(0xfff1f5f9),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(color: _border),
                                    ),
                                    child: Text(
                                      code,
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                        color: _navy,
                                      ),
                                    ),
                                  ),
                                const Spacer(),
                                TextButton.icon(
                                  onPressed: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute<void>(
                                        builder: (_) => _OrderReceiptScreen(
                                          order: item,
                                          session: widget.session,
                                        ),
                                      ),
                                    );
                                  },
                                  style: TextButton.styleFrom(
                                    foregroundColor: _navy,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 6,
                                    ),
                                    visualDensity: VisualDensity.compact,
                                  ),
                                  icon: const Icon(
                                    Icons.receipt_long_outlined,
                                    size: 16,
                                  ),
                                  label: const Text(
                                    'Ver boleta',
                                    style: TextStyle(fontWeight: FontWeight.w700),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                OutlinedButton.icon(
                                  onPressed: () => _downloadAndSaveOrderReceipt(
                                    context,
                                    widget.session,
                                    item,
                                  ),
                                  style: OutlinedButton.styleFrom(
                                    foregroundColor: _ink,
                                    side: const BorderSide(color: _border),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 6,
                                    ),
                                    visualDensity: VisualDensity.compact,
                                  ),
                                  icon: const Icon(
                                    Icons.download_outlined,
                                    size: 16,
                                  ),
                                  label: const Text(
                                    'PDF',
                                    style: TextStyle(fontWeight: FontWeight.w700),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    ),
  );
}

String _label(Object? value) {
  final raw = (value ?? 'RECIBIDO').toString().trim().toUpperCase();
  return switch (raw) {
    'RECIBIDO' || 'PENDIENTE_PAGO' => 'Recibido',
    'PREPARANDO' || 'PREPARADO' || 'PENDIENTE' => 'Preparando',
    'EN_CAMINO' || 'EN_RUTA' || 'EN RUTA' => 'En camino',
    'ENTREGADO' => 'Entregado',
    'CANCELADO' => 'Cancelado',
    _ => raw.replaceAll('_', ' ').toLowerCase(),
  };
}

int _statusIndex(Object? value) {
  final raw = (value ?? 'RECIBIDO').toString().trim().toUpperCase();
  return switch (raw) {
    'RECIBIDO' || 'PENDIENTE_PAGO' => 0,
    'PREPARANDO' || 'PREPARADO' || 'PENDIENTE' => 1,
    'EN_CAMINO' || 'EN_RUTA' || 'EN RUTA' => 2,
    'ENTREGADO' => 3,
    _ => 0,
  };
}

bool _isCancelled(Object? value) =>
    (value ?? '').toString().trim().toUpperCase() == 'CANCELADO';

class _OrderStatusPill extends StatelessWidget {
  const _OrderStatusPill({required this.status});
  final Object? status;

  @override
  Widget build(BuildContext context) {
    final cancelled = _isCancelled(status);
    final idx = _statusIndex(status);
    final bg = cancelled
        ? const Color(0xfffef2f2)
        : idx == 3
        ? const Color(0xffdcfce7)
        : const Color(0xfffef2f2);
    final border = cancelled
        ? const Color(0xfffca5a5)
        : idx == 3
        ? const Color(0xffbbf7d0)
        : const Color(0xfffecaca);
    final fg = cancelled
        ? const Color(0xffb91c1c)
        : idx == 3
        ? const Color(0xff166534)
        : _red;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        border: Border.all(color: border),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        _label(status),
        style: TextStyle(color: fg, fontSize: 12, fontWeight: FontWeight.w800),
      ),
    );
  }
}

class _OrderMiniProgress extends StatelessWidget {
  const _OrderMiniProgress({required this.status});
  final Object? status;

  @override
  Widget build(BuildContext context) {
    if (_isCancelled(status)) {
      return Container(
        height: 4,
        decoration: BoxDecoration(
          color: const Color(0xfffca5a5),
          borderRadius: BorderRadius.circular(999),
        ),
      );
    }
    final activeIdx = _statusIndex(status);
    return Row(
      children: [
        for (var i = 0; i < 4; i++)
          Expanded(
            child: Container(
              height: 4,
              margin: EdgeInsets.only(right: i == 3 ? 0 : 5),
              decoration: BoxDecoration(
                color: i < activeIdx || activeIdx == 3
                    ? const Color(0xff16a34a)
                    : i == activeIdx
                    ? _red
                    : const Color(0xffe2e8f0),
                borderRadius: BorderRadius.circular(999),
              ),
            ),
          ),
      ],
    );
  }
}

class _OrderStatusStepper extends StatelessWidget {
  const _OrderStatusStepper({required this.status});
  final Object? status;

  static const _steps = [
    (label: 'Recibido', icon: Icons.receipt_long_outlined),
    (label: 'Preparando', icon: Icons.inventory_2_outlined),
    (label: 'En camino', icon: Icons.local_shipping_outlined),
    (label: 'Entregado', icon: Icons.check_circle_outline),
  ];

  @override
  Widget build(BuildContext context) {
    if (_isCancelled(status)) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xfffef2f2),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xfffca5a5)),
        ),
        child: const Row(
          children: [
            Icon(Icons.cancel_outlined, color: Color(0xffb91c1c), size: 20),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Este pedido fue cancelado.',
                style: TextStyle(
                  color: Color(0xffb91c1c),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      );
    }
    final activeIdx = _statusIndex(status);
    return Stack(
      alignment: Alignment.topCenter,
      children: [
        Positioned(
          top: 17,
          left: 34,
          right: 34,
          child: Row(
            children: [
              for (var i = 0; i < _steps.length - 1; i++)
                Expanded(
                  child: Container(
                    height: 3,
                    color: i < activeIdx
                        ? const Color(0xff16a34a)
                        : const Color(0xffe2e8f0),
                  ),
                ),
            ],
          ),
        ),
        Row(
          children: [
            for (var i = 0; i < _steps.length; i++)
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: i < activeIdx || activeIdx == 3
                            ? const Color(0xffdcfce7)
                            : i == activeIdx
                            ? const Color(0xfffef2f2)
                            : Colors.white,
                        border: Border.all(
                          color: i < activeIdx || activeIdx == 3
                              ? const Color(0xff16a34a)
                              : i == activeIdx
                              ? _red
                              : const Color(0xffcbd5e1),
                          width: 2,
                        ),
                      ),
                      child: Icon(
                        i < activeIdx || activeIdx == 3
                            ? Icons.check_rounded
                            : _steps[i].icon,
                        size: 18,
                        color: i < activeIdx || activeIdx == 3
                            ? const Color(0xff166534)
                            : i == activeIdx
                            ? _red
                            : const Color(0xff94a3b8),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _steps[i].label,
                      textAlign: TextAlign.center,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: i == activeIdx
                            ? FontWeight.w800
                            : FontWeight.w700,
                        color: i < activeIdx || activeIdx == 3
                            ? const Color(0xff166534)
                            : i == activeIdx
                            ? _ink
                            : _muted,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ],
    );
  }
}

String _date(Object? value) =>
    value is String ? value.split('T').first : 'Sin fecha';

String _dateTime(Object? value) {
  if (value is! String || value.isEmpty) return 'Sin fecha';
  final parts = value.split('T');
  if (parts.length < 2 || parts[1].length < 5) return parts.first;
  return '${parts.first} · ${parts[1].substring(0, 5)}';
}

class _OrderSectionCard extends StatelessWidget {
  const _OrderSectionCard({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: _border),
    ),
    child: child,
  );
}

class _OrderInfoRow extends StatelessWidget {
  const _OrderInfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 10),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: _muted),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(fontSize: 11.5, color: _muted)),
              const SizedBox(height: 1),
              Text(
                value,
                style: const TextStyle(
                  color: _ink,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _OrderScreen extends StatelessWidget {
  const _OrderScreen({
    required this.order,
    required this.session,
    this.confirmed = false,
  });
  final Map<String, dynamic> order;
  final ShopSession session;
  final bool confirmed;

  @override
  Widget build(BuildContext context) {
    final events = records(order['events'] ?? []);
    final items = records(order['items'] ?? []);
    return Scaffold(
      appBar: AppBar(title: Text('Pedido #${order['id']}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (confirmed) ...[
            const _Heading('Pedido registrado'),
            const SizedBox(height: 10),
          ],
          _OrderSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Expanded(
                      child: Text(
                        'Estado del pedido',
                        style: TextStyle(
                          color: _ink,
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    _OrderStatusPill(status: order['status']),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Entrega estimada: ${_date(order['estimatedDelivery'])}',
                  style: const TextStyle(color: _muted, fontSize: 13),
                ),
                const SizedBox(height: 16),
                _OrderStatusStepper(status: order['status']),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _OrderSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Entrega y pago',
                  style: TextStyle(
                    color: _ink,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 12),
                _OrderInfoRow(
                  icon: Icons.location_on_outlined,
                  label: 'Dirección de envío',
                  value:
                      '${order['shippingAddress'] ?? 'Sin dirección registrada'}${order['shippingCity'] != null ? ', ${order['shippingCity']}' : ''}',
                ),
                _OrderInfoRow(
                  icon: Icons.payments_outlined,
                  label: 'Método de pago',
                  value: _labelPayment(order['paymentMethod']),
                ),
                if (order['demoCardLastFour'] case final String lastFour)
                  _OrderInfoRow(
                    icon: Icons.credit_card_outlined,
                    label: 'Tarjeta',
                    value: '•••• •••• •••• $lastFour',
                  ),
                if (order['receiptCode'] case final String code)
                  _OrderInfoRow(
                    icon: Icons.confirmation_number_outlined,
                    label: 'Comprobante',
                    value: code,
                  ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute<void>(
                              builder: (_) => _OrderReceiptScreen(
                                order: order,
                                session: session,
                              ),
                            ),
                          );
                        },
                        style: OutlinedButton.styleFrom(
                          foregroundColor: _navy,
                          side: const BorderSide(color: _navy),
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.receipt_long_outlined, size: 18),
                        label: const Text(
                          'Ver boleta',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => _downloadAndSaveOrderReceipt(
                          context,
                          session,
                          order,
                        ),
                        style: FilledButton.styleFrom(
                          backgroundColor: _ink,
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.download_outlined, size: 18),
                        label: const Text(
                          'Descargar PDF',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _OrderSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Productos',
                  style: TextStyle(
                    color: _ink,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                for (final item in items)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                (item['productName'] ?? item['name'] ?? 'Producto')
                                    .toString(),
                                style: const TextStyle(
                                  color: _ink,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                '${item['quantity']} unidades',
                                style: const TextStyle(
                                  color: _muted,
                                  fontSize: 12.5,
                                ),
                              ),
                              if (item['serialNumbers'] is List &&
                                  (item['serialNumbers'] as List).isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 3),
                                  child: Text(
                                    'S/N: ${(item['serialNumbers'] as List).map((e) => e.toString()).join(', ')}',
                                    style: const TextStyle(
                                      color: Color(0xFF1E3A8A),
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                )
                              else if (item['requiresSerial'] == true)
                                Padding(
                                  padding: const EdgeInsets.only(top: 3),
                                  child: Text(
                                    const {'RECIBIDO', 'PENDIENTE', 'PENDIENTE_PAGO'}
                                            .contains((order['status'] ?? '').toString().toUpperCase())
                                        ? 'S/N: Pendiente de asignación en almacén'
                                        : 'S/N: Sin serie registrada en despacho',
                                    style: const TextStyle(
                                      color: _muted,
                                      fontSize: 11.5,
                                      fontStyle: FontStyle.italic,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                        Text(
                          soles((item['amount'] as num?) ?? 0),
                          style: const TextStyle(
                            color: _ink,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                const Divider(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Total',
                      style: TextStyle(
                        color: _ink,
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      soles(order['totalAmount'] as num),
                      style: const TextStyle(
                        color: _ink,
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _OrderSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Seguimiento',
                  style: TextStyle(
                    color: _ink,
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 12),
                if (events.isEmpty)
                  const Text(
                    'Sin novedades de envío.',
                    style: TextStyle(color: _muted),
                  ),
                for (var i = 0; i < events.length; i++)
                  _TimelineEventItem(
                    status: _label(events[i]['status']),
                    message: (events[i]['message'] ?? '').toString(),
                    timestamp: _dateTime(
                      events[i]['createdAt'] ?? events[i]['eventDate'],
                    ),
                    isLatest: i == events.length - 1,
                    isLast: i == events.length - 1,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TimelineEventItem extends StatelessWidget {
  const _TimelineEventItem({
    required this.status,
    required this.message,
    required this.timestamp,
    required this.isLatest,
    required this.isLast,
  });

  final String status;
  final String message;
  final String timestamp;
  final bool isLatest;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 20,
            child: Column(
              children: [
                Container(
                  width: 12,
                  height: 12,
                  margin: const EdgeInsets.only(top: 4),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: isLatest ? _red : const Color(0xffcbd5e1),
                    border: Border.all(
                      color: isLatest
                          ? const Color(0xfffecaca)
                          : Colors.white,
                      width: 2,
                    ),
                  ),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      color: const Color(0xffe2e8f0),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: isLast ? 0 : 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          status,
                          style: const TextStyle(
                            color: _ink,
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      Text(
                        timestamp,
                        style: const TextStyle(color: _muted, fontSize: 11.5),
                      ),
                    ],
                  ),
                  if (message.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      message,
                      style: const TextStyle(color: _muted, fontSize: 13),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

String _labelPayment(Object? value) =>
    (value ?? 'Por definir').toString().replaceAll('_', ' ').toUpperCase();

const _downloadsChannel = MethodChannel('pe.perunec.perunec_store/downloads');

Future<void> _downloadAndSaveOrderReceipt(
  BuildContext context,
  ShopSession session,
  Map<String, dynamic> order,
) async {
  final messenger = ScaffoldMessenger.of(context);
  final rawCode = (order['receiptCode'] ?? order['id'] ?? 'comprobante')
      .toString()
      .replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '');
  final fileName = 'Boleta_$rawCode.pdf';

  messenger
    ..hideCurrentSnackBar()
    ..showSnackBar(
      const SnackBar(
        content: Text('Generando y descargando boleta PDF...'),
        duration: Duration(seconds: 2),
      ),
    );

  try {
    final bytes = await session.downloadReceiptPdf(order['id']);
    final saved = await _downloadsChannel.invokeMapMethod<String, dynamic>(
      'savePdf',
      {'fileName': fileName, 'bytes': bytes},
    );
    final savedPath = (saved?['savedPath'] ?? 'Descargas/$fileName').toString();
    final uri = (saved?['uri'] ?? '').toString();
    if (!context.mounted) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text('Boleta guardada en $savedPath'),
          duration: const Duration(seconds: 5),
          action: uri.isNotEmpty
              ? SnackBarAction(
                  label: 'Abrir',
                  onPressed: () {
                    _downloadsChannel.invokeMethod<bool>('openPdf', {'uri': uri});
                  },
                )
              : null,
        ),
      );
  } catch (error) {
    if (!context.mounted) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            operationError(error, 'No se pudo descargar la boleta PDF.'),
          ),
        ),
      );
  }
}

class _OrderReceiptScreen extends StatelessWidget {
  const _OrderReceiptScreen({
    required this.order,
    required this.session,
  });

  final Map<String, dynamic> order;
  final ShopSession session;

  @override
  Widget build(BuildContext context) {
    final isFactura =
        order['documentType']?.toString().toUpperCase() == 'FACTURA';
    final docTitle =
        isFactura ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA';
    final idStr = (order['id'] ?? 0).toString().padLeft(8, '0');
    final series = '${isFactura ? 'F001' : 'B001'}-$idStr';
    final verifyCode = (order['receiptCode'] ?? 'ORD-${order['id']}').toString();
    final total = ((order['totalAmount'] as num?) ?? 0).toDouble();
    final shipping = ((order['shippingCost'] as num?) ?? 0).toDouble();
    final opGravada = total / 1.18;
    final igv = total - opGravada;
    final items = records(order['items'] ?? []);

    final clientName =
        (order['clientName'] ?? session.profile?['firstName'] ?? 'Cliente PeruNec')
            .toString();
    final clientDoc = (order['clientDocument'] ?? '-').toString();
    final address =
        '${order['shippingAddress'] ?? '-'}${order['shippingCity'] != null ? ', ${order['shippingCity']}' : ''}';
    final payment = _labelPayment(order['paymentMethod']);
    final cardLast4 = order['demoCardLastFour']?.toString();

    return Scaffold(
      appBar: AppBar(title: Text('Boleta · $series')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: _border),
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  color: _navy,
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text(
                            'PERUNEC ',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.8,
                            ),
                          ),
                          const Text(
                            'SAC',
                            style: TextStyle(
                              color: _red,
                              fontSize: 13,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          const Spacer(),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 5,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              series,
                              style: const TextStyle(
                                color: _red,
                                fontWeight: FontWeight.w900,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        docTitle,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const Text(
                        'RUC: 20123456789 · Chiclayo, Lambayeque - Perú',
                        style: TextStyle(color: Colors.white70, fontSize: 11.5),
                      ),
                    ],
                  ),
                ),
                Container(
                  color: const Color(0xffeff6ff),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                  child: Row(
                    children: [
                      QrImageView(
                        data:
                            'PERUNEC|$verifyCode|ID:${order['id']}|TOTAL:${total.toStringAsFixed(2)}',
                        size: 62,
                        padding: EdgeInsets.zero,
                        backgroundColor: Colors.white,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'CÓDIGO DE VERIFICACIÓN / RECLAMO',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                color: _muted,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              verifyCode,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: Color(0xff1d4ed8),
                              ),
                            ),
                            const Text(
                              'Presenta este código o tu S/N en tienda ante cualquier reclamo.',
                              style: TextStyle(fontSize: 11, color: _muted),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: 'Copiar código',
                        onPressed: () async {
                          await Clipboard.setData(
                            ClipboardData(text: verifyCode),
                          );
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('Código $verifyCode copiado.'),
                            ),
                          );
                        },
                        icon: const Icon(Icons.copy_rounded, color: _navy),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _ReceiptLine('Cliente', clientName),
                      _ReceiptLine('DNI / Documento', clientDoc),
                      _ReceiptLine('Fecha', _dateTime(order['saleDate'])),
                      _ReceiptLine(
                        'Pago',
                        cardLast4 != null
                            ? '$payment (•••• $cardLast4)'
                            : payment,
                      ),
                      _ReceiptLine('Entrega', address),
                      const Divider(height: 22),
                      const Text(
                        'DETALLE DE COMPRA',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          color: _muted,
                        ),
                      ),
                      const SizedBox(height: 8),
                      for (final item in items) ...[
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${item['quantity']} × ${item['productName'] ?? 'Producto'}',
                                    style: const TextStyle(
                                      color: _ink,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  if (item['sku'] case final String sku)
                                    Text(
                                      'SKU: $sku',
                                      style: const TextStyle(
                                        color: _muted,
                                        fontSize: 11.5,
                                      ),
                                    ),
                                  if (item['serialNumbers'] is List &&
                                      (item['serialNumbers'] as List)
                                          .isNotEmpty)
                                    Text(
                                      'S/N: ${(item['serialNumbers'] as List).map((e) => e.toString()).join(', ')}',
                                      style: const TextStyle(
                                        color: Color(0xff1d4ed8),
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    )
                                  else if (item['requiresSerial'] == true)
                                    Text(
                                      const {'RECIBIDO', 'PENDIENTE', 'PENDIENTE_PAGO'}
                                              .contains((order['status'] ?? '').toString().toUpperCase())
                                          ? 'S/N: Pendiente de asignación en almacén'
                                          : 'S/N: Sin serie registrada en despacho',
                                      style: const TextStyle(
                                        color: _muted,
                                        fontSize: 11.5,
                                        fontStyle: FontStyle.italic,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            Text(
                              soles((item['amount'] as num?) ?? 0),
                              style: const TextStyle(
                                color: _ink,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                      ],
                      const Divider(height: 20),
                      if (shipping > 0)
                        _ReceiptAmountRow('Costo de envío', soles(shipping)),
                      _ReceiptAmountRow('Op. Gravada', soles(opGravada)),
                      _ReceiptAmountRow('IGV (18%)', soles(igv)),
                      const Divider(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'IMPORTE TOTAL',
                            style: TextStyle(
                              color: _ink,
                              fontSize: 15.5,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          Text(
                            soles(total),
                            style: const TextStyle(
                              color: _ink,
                              fontSize: 17,
                              fontWeight: FontWeight.w900,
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
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: () =>
                _downloadAndSaveOrderReceipt(context, session, order),
            icon: const Icon(Icons.download_outlined),
            label: const Text('Descargar Boleta (PDF)'),
          ),
        ],
      ),
    );
  }
}

class _ReceiptLine extends StatelessWidget {
  const _ReceiptLine(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 5),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 112,
          child: Text(
            '$label:',
            style: const TextStyle(
              color: _muted,
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(
              color: _ink,
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    ),
  );
}

class _ReceiptAmountRow extends StatelessWidget {
  const _ReceiptAmountRow(this.label, this.amount);
  final String label;
  final String amount;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 4),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(color: _muted, fontSize: 13)),
        Text(
          amount,
          style: const TextStyle(
            color: _ink,
            fontSize: 13,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}
