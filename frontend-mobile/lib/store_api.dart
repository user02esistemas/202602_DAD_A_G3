import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

class StoreApi {
  StoreApi(String baseUrl) : origin = Uri.parse(baseUrl);
  final Uri origin;

  Future<dynamic> request(
    String path, {
    String method = 'GET',
    String? token,
    Object? data,
  }) async {
    const timeout = Duration(seconds: 10);
    final client = HttpClient()..connectionTimeout = timeout;
    try {
      final uri = origin.resolve('/api$path');
      final request = await client.openUrl(method, uri).timeout(timeout);
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');
      if (token != null) {
        request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
      }
      if (data != null) {
        request.headers.contentType = ContentType.json;
        request.write(jsonEncode(data));
      }
      final response = await request.close().timeout(timeout);
      final body = await response
          .transform(utf8.decoder)
          .join()
          .timeout(timeout);
      dynamic decoded;
      try {
        decoded = body.isEmpty ? null : jsonDecode(body);
      } on FormatException {
        if (response.statusCode < 400) rethrow;
      }
      if (response.statusCode >= 400) {
        final message = decoded is Map ? decoded['message'] : null;
        throw StoreApiError(
          response.statusCode,
          message is String ? message : null,
        );
      }
      return decoded;
    } finally {
      client.close(force: true);
    }
  }

  Future<Uint8List> requestBytes(String path, {String? token}) async {
    const timeout = Duration(seconds: 15);
    final client = HttpClient()..connectionTimeout = timeout;
    try {
      final uri = origin.resolve('/api$path');
      final request = await client.getUrl(uri).timeout(timeout);
      request.headers.set(HttpHeaders.acceptHeader, 'application/pdf');
      if (token != null) {
        request.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
      }
      final response = await request.close().timeout(timeout);
      final builder = BytesBuilder(copy: false);
      await for (final chunk in response.timeout(timeout)) {
        builder.add(chunk);
      }
      final bytes = builder.takeBytes();
      if (response.statusCode >= 400) {
        String? message;
        try {
          final decoded = jsonDecode(utf8.decode(bytes));
          if (decoded is Map && decoded['message'] is String) {
            message = decoded['message'] as String;
          }
        } catch (_) {}
        throw StoreApiError(response.statusCode, message);
      }
      return bytes;
    } finally {
      client.close(force: true);
    }
  }
}

class StoreApiError implements Exception {
  const StoreApiError(this.status, this.message);
  final int status;
  final String? message;
}

String operationError(Object error, String fallback) {
  if (error is StoreApiError) {
    if (error.status == 401 || error.status == 403) {
      return 'Comprueba tus credenciales o vuelve a iniciar sesión.';
    }
    final message = error.message;
    if (error.status < 500 &&
        message != null &&
        message.isNotEmpty &&
        message != 'No message available') {
      return message;
    }
  }
  return fallback;
}

List<Map<String, dynamic>> records(dynamic response) =>
    (response as List<dynamic>).cast<Map<String, dynamic>>();
