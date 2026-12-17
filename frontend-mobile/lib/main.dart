import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'catalog_api.dart';
import 'store_app.dart';
import 'store_api.dart';
import 'shop_session.dart';

void main() {
  const apiUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: kDebugMode ? 'http://127.0.0.1:8080' : '',
  );
  WidgetsFlutterBinding.ensureInitialized();
  final api = StoreApi(apiUrl);
  final session = ShopSession(api)..restore();
  runApp(
    StoreApp(fetchCatalog: CatalogApi(api).fetchCatalog, session: session),
  );
}
