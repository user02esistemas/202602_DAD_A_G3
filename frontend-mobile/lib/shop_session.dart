import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:url_launcher/url_launcher.dart';

import 'store_api.dart';

class ShopSession extends ChangeNotifier {
  ShopSession(this.api, {this._storage = const FlutterSecureStorage()});

  final StoreApi api;
  final FlutterSecureStorage _storage;
  static const _tokenKey = 'perunec_customer_token';
  String? _token;
  Future<void>? _googleInitialization;
  Map<String, dynamic>? profile;
  bool restoring = true;

  bool get signedIn => profile != null;

  Future<void> restore() async {
    try {
      final saved = await _storage.read(key: _tokenKey);
      if (saved != null) {
        try {
          await _load(saved);
        } on StoreApiError catch (error) {
          if (error.status == 401 || error.status == 403) {
            await _storage.delete(key: _tokenKey);
          }
        }
      }
    } catch (_) {
      // A network or storage failure leaves the store available as a guest.
    } finally {
      restoring = false;
      notifyListeners();
    }
  }

  Future<void> signIn(
    Map<String, String> data, {
    required bool register,
  }) async {
    final result =
        (await api.request(
              register ? '/auth/register-client' : '/auth/login',
              method: 'POST',
              data: data,
            ))
            as Map<String, dynamic>;
    await _acceptSession(result);
  }

  Future<void> _acceptSession(Map<String, dynamic> result) async {
    if (result['role'].toString().toUpperCase() != 'CLIENTE') {
      throw const StoreApiError(403, null);
    }
    final token = result['token'] as String;
    await _load(token);
    await _storage.write(key: _tokenKey, value: token);
    notifyListeners();
  }

  Future<bool> signInWithGoogle() async {
    const serverId = String.fromEnvironment(
      'GOOGLE_SERVER_CLIENT_ID',
      defaultValue:
          '1009219968501-b6dba7pcs9blg6lj5cnhk32tol2fn7el.apps.googleusercontent.com',
    );
    final google = GoogleSignIn.instance;
    try {
      await (_googleInitialization ??= google.initialize(
        serverClientId: serverId,
      ));
      final account = await google.authenticate();
      final idToken = account.authentication.idToken;
      if (idToken == null) {
        throw const StoreApiError(400, 'Google no devolvió una credencial.');
      }
      final result =
          (await api.request(
                '/auth/google',
                method: 'POST',
                data: {'idToken': idToken},
              ))
              as Map<String, dynamic>;
      await _acceptSession(result);
      return true;
    } on GoogleSignInException catch (error) {
      if (error.code == GoogleSignInExceptionCode.canceled) return false;
      throw const StoreApiError(
        400,
        'No se pudo abrir el acceso con Google. Comprueba la configuración de Android o ingresa por correo.',
      );
    }
  }

  Future<bool> signInWithBrowser(
    void Function(String code) showCode,
    bool Function() isWaiting,
  ) async {
    const origin = String.fromEnvironment(
      'STORE_WEB_URL',
      defaultValue: kDebugMode ? 'http://localhost:5174' : '',
    );
    final web = Uri.tryParse(origin);
    if (web == null || !web.hasAuthority ||
        !(web.scheme == 'https' || (kDebugMode && web.host == 'localhost' && web.scheme == 'http'))) {
      throw const StoreApiError(400, 'Configura la dirección web de la tienda.');
    }
    final challenge = (await api.request('/auth/mobile/start', method: 'POST')) as Map<String, dynamic>;
    final id = challenge['id'] as String;
    final verifier = challenge['verifier'] as String;
    final url = web.resolve('/login/mobile').replace(queryParameters: {'request': id});
    if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
      throw const StoreApiError(400, 'No se pudo abrir el navegador.');
    }
    showCode(id.substring(id.length - 6).toUpperCase());
    final end = DateTime.now().add(const Duration(minutes: 3));
    while (isWaiting() && DateTime.now().isBefore(end)) {
      await Future<void>.delayed(const Duration(milliseconds: 1400));
      if (!isWaiting()) return false;
      try {
        final response = await api.request('/auth/mobile/exchange', method: 'POST',
          data: {'id': id, 'verifier': verifier});
        if (response is Map<String, dynamic> && isWaiting()) {
          await _acceptSession(response);
          return true;
        }
      } on StoreApiError catch (error) {
        if (error.status == 404) rethrow;
      } catch (_) {
        // Ignore transient network pause while browser returns to foreground.
      }
    }
    if (!isWaiting()) return false;
    throw const StoreApiError(400, 'La vinculación venció. Vuelve a abrir Google.');
  }

  Future<void> saveDemoCard(Map<String, dynamic>? card) async {
    profile =
        (await request(
              '/mi-cuenta/tarjeta-demo',
              method: card == null ? 'DELETE' : 'PUT',
              data: card,
            ))
            as Map<String, dynamic>;
    notifyListeners();
  }

  Future<void> _load(String token) async {
    profile =
        (await api.request('/mi-cuenta', token: token)) as Map<String, dynamic>;
    _token = token;
  }

  Future<dynamic> request(String path, {String method = 'GET', Object? data}) {
    final token = _token;
    if (token == null) return Future.error(const StoreApiError(401, null));
    return api.request(path, method: method, token: token, data: data);
  }

  Future<Uint8List> downloadReceiptPdf(Object? orderId) {
    final token = _token;
    if (token == null) return Future.error(const StoreApiError(401, null));
    return api.requestBytes('/pedidos/$orderId/boleta', token: token);
  }

  Future<void> update(Map<String, String> data) async {
    final next =
        (await request('/mi-cuenta', method: 'PUT', data: data))
            as Map<String, dynamic>;
    if (next['token'] case final String token) {
      _token = token;
      await _storage.write(key: _tokenKey, value: token);
    }
    profile = next;
    notifyListeners();
  }

  Future<void> signOut() async {
    _token = null;
    profile = null;
    notifyListeners();
    try {
      await _storage.delete(key: _tokenKey);
    } catch (_) {
      // Clear local session state even if keystore cleanup fails.
    }
  }
}
