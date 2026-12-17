import 'store_api.dart';

String soles(num amount) => 'S/ ${amount.toStringAsFixed(2)}';

class Category {
  const Category({
    required this.id,
    required this.name,
    this.brandIds = const [],
    this.image,
  });

  final int id;
  final String name;
  final List<int> brandIds;
  final Uri? image;
}

class Promotion {
  const Promotion({
    required this.title,
    required this.image,
    this.subtitle,
    this.link,
  });
  final String title;
  final String? subtitle;
  final String? link;
  final Uri? image;
}

class Product {
  const Product({
    required this.id,
    required this.name,
    required this.price,
    required this.stock,
    this.categoryId,
    this.category,
    this.brand,
    this.sku,
    this.description,
    this.images = const [],
    this.regularPrice,
    this.discountPercent = 0,
    this.freeShipping = false,
    this.shippingCost = 0,
    this.minimumStock = 0,
    this.badges = const [],
  });

  factory Product.fromJson(Map<String, dynamic> json, Uri origin) {
    final mainImage = json['imageUrl'] as String?;
    final imagePaths = <String>{
      if (mainImage != null && mainImage.isNotEmpty) mainImage,
      for (final image in (json['images'] as List<dynamic>?) ?? const [])
        if (image['imageUrl'] case final String path when path.isNotEmpty) path,
    };
    return Product(
      id: json['id'] as int,
      name: json['name'] as String,
      price: json['salePrice'] as num,
      stock: json['stock'] as int,
      categoryId: json['categoryId'] as int?,
      category: json['categoryName'] as String?,
      brand: json['brandName'] as String?,
      sku: json['sku'] as String?,
      description: json['description'] as String?,
      images: imagePaths.map(origin.resolve).toList(growable: false),
      regularPrice: json['regularPrice'] as num?,
      discountPercent: (json['discountPercent'] as num?)?.toInt() ?? 0,
      freeShipping: json['freeShipping'] == true,
      shippingCost: (json['shippingCost'] as num?) ?? 0,
      minimumStock: (json['minimumStock'] as num?)?.toInt() ?? 0,
      badges: ((json['badges'] as List?) ?? const [])
          .whereType<String>()
          .toList(growable: false),
    );
  }

  final int id;
  final String name;
  final num price;
  final int stock;
  final int? categoryId;
  final String? category;
  final String? brand;
  final String? sku;
  final String? description;
  final List<Uri> images;
  final num? regularPrice;
  final int discountPercent;
  final bool freeShipping;
  final num shippingCost;
  final int minimumStock;
  final List<String> badges;

  Uri? get image => images.firstOrNull;
  String get priceLabel => soles(price);
  String? get regularPriceLabel =>
      (regularPrice != null && regularPrice! > price)
          ? soles(regularPrice!)
          : null;
  int get effectiveDiscount {
    if (discountPercent > 0) return discountPercent;
    if (regularPrice != null && regularPrice! > price && regularPrice! > 0) {
      return (((regularPrice! - price) / regularPrice!) * 100).round();
    }
    return 0;
  }

  bool get hasOffer => effectiveDiscount > 0;
  bool get isLowStock =>
      stock > 0 && stock <= (minimumStock > 0 ? minimumStock : 3);
}

class Catalog {
  const Catalog({
    required this.products,
    required this.categories,
    this.brands = const {},
    this.promotions = const [],
  });

  final List<Product> products;
  final List<Category> categories;
  final Map<int, String> brands;
  final List<Promotion> promotions;
}

class CatalogApi {
  CatalogApi(this.api);
  final StoreApi api;

  Future<Catalog> fetchCatalog() async {
    final lists = await Future.wait([
      api.request('/products/public'),
      api.request('/categories'),
      api.request('/brands'),
      api.request('/public/carousel'),
    ]);
    return Catalog(
      products: [
        for (final row in records(lists[0])) Product.fromJson(row, api.origin),
      ],
      categories: [
        for (final row in records(lists[1]))
          if (row['active'] == true)
            Category(
              id: row['id'] as int,
              name: row['name'] as String,
              brandIds: ((row['brandIds'] as List?) ?? const []).cast<int>(),
              image: (row['imageUrl'] as String?)?.isNotEmpty == true
                  ? api.origin.resolve(row['imageUrl'] as String)
                  : null,
            ),
      ],
      brands: {
        for (final row in records(lists[2]))
          if (row['active'] == true) row['id'] as int: row['name'] as String,
      },
      promotions: [
        for (final row in records(lists[3]))
          Promotion(
            title: row['title'] as String,
            subtitle: row['subtitle'] as String?,
            link: row['link'] as String?,
            image: (row['imageUrl'] as String?)?.isNotEmpty == true
                ? api.origin.resolve(row['imageUrl'] as String)
                : null,
          ),
      ],
    );
  }
}
