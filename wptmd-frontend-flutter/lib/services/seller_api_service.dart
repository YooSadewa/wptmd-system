import 'dart:convert';
import 'package:dio/dio.dart';
import '../config/api_config.dart';
import '../models/seller_models.dart';
import 'token_storage.dart';

class ApiException implements Exception {
  const ApiException(
    this.message, {
    this.statusCode,
    this.isNetworkError = false,
  });

  final String message;
  final int? statusCode;
  final bool isNetworkError;

  bool get isUnauthorized => statusCode == 401;

  @override
  String toString() => message;
}

abstract class SellerApiService {
  Future<({String token, SellerUser user})> loginWithPin(String pin);
  Future<SellerUser> getMe();
  Future<void> logout();
  Future<AppVersionInfo> getAppVersion();

  Future<List<SellerOrder>> getActiveOrders();
  Future<SellerOrder> updateOrderStatus(int orderId, SellerOrderAction action);
  Future<SellerOrder> cancelOrderItem(int itemId);

  Future<List<SellerBillSummary>> getOpenBills();
  Future<SellerBillDetail> getBillDetail(int billId);
  Future<SellerBillDetail> recordPayment(
    int billId, {
    required PaymentMethod method,
    required int amount,
  });
  Future<SellerBillDetail> closeBill(int billId);

  Future<List<SellerCategory>> getCategories();
  Future<SellerCategory> createCategory({
    required String name,
    int? sortOrder,
    bool? isHidden,
  });
  Future<SellerCategory> updateCategory(
    int id, {
    String? name,
    int? sortOrder,
    bool? isHidden,
  });

  Future<List<SellerTopping>> getToppings();
  Future<SellerTopping> createTopping({
    required String name,
    required int price,
    bool? isAvailable,
    bool? isHidden,
  });
  Future<SellerTopping> updateTopping(
    int id, {
    String? name,
    int? price,
    bool? isAvailable,
    bool? isHidden,
  });

  Future<List<SellerMenuItem>> getMenus();
  Future<SellerMenuItem> createMenu({
    required int categoryId,
    required String name,
    required int price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
  });
  Future<SellerMenuItem> updateMenu(
    int id, {
    int? categoryId,
    String? name,
    int? price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
    bool removePhoto = false,
  });

  Future<DailyReportData> getDailyReport(String date);
}

class DioSellerApiService implements SellerApiService {
  DioSellerApiService({
    required this._tokenStorage,
    String? baseUrl,
    Dio? dio,
  }) : _dio =
           dio ??
           Dio(
             BaseOptions(
               baseUrl: baseUrl ?? ApiConfig.apiBaseUrl,
               connectTimeout: const Duration(seconds: 10),
               receiveTimeout: const Duration(seconds: 15),
               sendTimeout: const Duration(seconds: 20),
               headers: const {'Accept': 'application/json'},
             ),
           ) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          if (!options.headers.containsKey('Authorization')) {
            final token = await _tokenStorage.readToken();
            if (token != null && token.isNotEmpty) {
              options.headers['Authorization'] = 'Bearer $token';
            }
          }
          handler.next(options);
        },
      ),
    );
  }

  final TokenStorage _tokenStorage;
  final Dio _dio;

  Future<T> _request<T>(
    Future<Response<dynamic>> Function() call,
    T Function(Map<String, dynamic> json) parser,
  ) async {
    try {
      final response = await call();
      final data = response.data;
      if (data is Map<String, dynamic>) {
        return parser(data);
      }
      throw const ApiException('Respons server tidak valid.');
    } on DioException catch (e) {
      throw _mapDioError(e);
    }
  }

  ApiException _mapDioError(DioException error) {
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.sendTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.connectionError) {
      return const ApiException(
        'Tidak dapat terhubung ke server. Periksa koneksi internet.',
        isNetworkError: true,
      );
    }

    final response = error.response;
    if (response == null) {
      return const ApiException(
        'Gagal terhubung ke server. Coba lagi sebentar.',
        isNetworkError: true,
      );
    }

    final statusCode = response.statusCode;
    final data = response.data;
    String? serverMessage;
    if (data is Map<String, dynamic>) {
      final rawMessage = data['message'];
      if (rawMessage is String && rawMessage.trim().isNotEmpty) {
        serverMessage = rawMessage.trim();
      } else if (rawMessage is List && rawMessage.isNotEmpty) {
        serverMessage = rawMessage.map((e) => e.toString()).join(', ');
      }
    }

    if (statusCode == 429) {
      return ApiException(
        serverMessage ?? 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
        statusCode: statusCode,
      );
    }

    return ApiException(
      serverMessage ?? 'Terjadi kesalahan pada server ($statusCode).',
      statusCode: statusCode,
    );
  }

  @override
  Future<({String token, SellerUser user})> loginWithPin(String pin) {
    return _request(
      () => _dio.post('/auth/pin', data: {'pin': pin}),
      (json) => (
        token: json['token'] as String,
        user: SellerUser.fromJson(json['user'] as Map<String, dynamic>),
      ),
    );
  }

  @override
  Future<SellerUser> getMe() {
    return _request(
      () => _dio.get('/auth/me'),
      (json) => SellerUser.fromJson(json['user'] as Map<String, dynamic>),
    );
  }

  @override
  Future<void> logout() async {
    try {
      await _dio.post('/auth/logout');
    } on DioException {
      // Best-effort token revocation on server; local token is always cleared.
    }
  }

  @override
  Future<AppVersionInfo> getAppVersion() {
    return _request(
      () => _dio.get('/app-version'),
      AppVersionInfo.fromJson,
    );
  }

  @override
  Future<List<SellerOrder>> getActiveOrders() {
    return _request(
      () => _dio.get('/orders', queryParameters: {'status': 'pending,accepted'}),
      (json) => ((json['orders'] as List<dynamic>?) ?? const [])
          .map((o) => SellerOrder.fromJson(o as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<SellerOrder> updateOrderStatus(
    int orderId,
    SellerOrderAction action,
  ) {
    return _request(
      () => _dio.patch('/orders/$orderId', data: {'action': action.apiValue}),
      (json) => SellerOrder.fromJson(json['order'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerOrder> cancelOrderItem(int itemId) {
    return _request(
      () => _dio.post('/order-items/$itemId/cancel'),
      (json) => SellerOrder.fromJson(json['order'] as Map<String, dynamic>),
    );
  }

  @override
  Future<List<SellerBillSummary>> getOpenBills() {
    return _request(
      () => _dio.get('/bills', queryParameters: {'status': 'open'}),
      (json) => ((json['bills'] as List<dynamic>?) ?? const [])
          .map((b) => SellerBillSummary.fromJson(b as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<SellerBillDetail> getBillDetail(int billId) {
    return _request(
      () => _dio.get('/bills/$billId'),
      (json) => SellerBillDetail.fromJson(json['bill'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerBillDetail> recordPayment(
    int billId, {
    required PaymentMethod method,
    required int amount,
  }) {
    return _request(
      () => _dio.post(
        '/bills/$billId/payments',
        data: {'method': method.apiValue, 'amount': amount},
      ),
      (json) => SellerBillDetail.fromJson(json['bill'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerBillDetail> closeBill(int billId) {
    return _request(
      () => _dio.post('/bills/$billId/close'),
      (json) => SellerBillDetail.fromJson(json['bill'] as Map<String, dynamic>),
    );
  }

  @override
  Future<List<SellerCategory>> getCategories() {
    return _request(
      () => _dio.get('/categories'),
      (json) => ((json['categories'] as List<dynamic>?) ?? const [])
          .map((c) => SellerCategory.fromJson(c as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<SellerCategory> createCategory({
    required String name,
    int? sortOrder,
    bool? isHidden,
  }) {
    return _request(
      () => _dio.post(
        '/categories',
        data: {
          'name': name,
          'sortOrder': ?sortOrder,
          'isHidden': ?isHidden,
        },
      ),
      (json) => SellerCategory.fromJson(json['category'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerCategory> updateCategory(
    int id, {
    String? name,
    int? sortOrder,
    bool? isHidden,
  }) {
    return _request(
      () => _dio.patch(
        '/categories/$id',
        data: {
          'name': ?name,
          'sortOrder': ?sortOrder,
          'isHidden': ?isHidden,
        },
      ),
      (json) => SellerCategory.fromJson(json['category'] as Map<String, dynamic>),
    );
  }

  @override
  Future<List<SellerTopping>> getToppings() {
    return _request(
      () => _dio.get('/toppings'),
      (json) => ((json['toppings'] as List<dynamic>?) ?? const [])
          .map((t) => SellerTopping.fromJson(t as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<SellerTopping> createTopping({
    required String name,
    required int price,
    bool? isAvailable,
    bool? isHidden,
  }) {
    return _request(
      () => _dio.post(
        '/toppings',
        data: {
          'name': name,
          'price': price,
          'isAvailable': ?isAvailable,
          'isHidden': ?isHidden,
        },
      ),
      (json) => SellerTopping.fromJson(json['topping'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerTopping> updateTopping(
    int id, {
    String? name,
    int? price,
    bool? isAvailable,
    bool? isHidden,
  }) {
    return _request(
      () => _dio.patch(
        '/toppings/$id',
        data: {
          'name': ?name,
          'price': ?price,
          'isAvailable': ?isAvailable,
          'isHidden': ?isHidden,
        },
      ),
      (json) => SellerTopping.fromJson(json['topping'] as Map<String, dynamic>),
    );
  }

  @override
  Future<List<SellerMenuItem>> getMenus() {
    return _request(
      () => _dio.get('/menus'),
      (json) => ((json['menus'] as List<dynamic>?) ?? const [])
          .map((m) => SellerMenuItem.fromJson(m as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<SellerMenuItem> createMenu({
    required int categoryId,
    required String name,
    required int price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
  }) async {
    if (photoFilePath != null && photoFilePath.isNotEmpty) {
      final formData = FormData.fromMap({
        'categoryId': categoryId.toString(),
        'name': name,
        'price': price.toString(),
        if (isAvailable != null) 'isAvailable': isAvailable.toString(),
        if (isHidden != null) 'isHidden': isHidden.toString(),
        if (toppingIds != null) 'toppingIds': jsonEncode(toppingIds),
        'photo': await MultipartFile.fromFile(photoFilePath),
      });
      return _request(
        () => _dio.post('/menus', data: formData),
        (json) => SellerMenuItem.fromJson(json['menu'] as Map<String, dynamic>),
      );
    }

    return _request(
      () => _dio.post(
        '/menus',
        data: {
          'categoryId': categoryId,
          'name': name,
          'price': price,
          'isAvailable': ?isAvailable,
          'isHidden': ?isHidden,
          'toppingIds': ?toppingIds,
        },
      ),
      (json) => SellerMenuItem.fromJson(json['menu'] as Map<String, dynamic>),
    );
  }

  @override
  Future<SellerMenuItem> updateMenu(
    int id, {
    int? categoryId,
    String? name,
    int? price,
    List<int>? toppingIds,
    bool? isAvailable,
    bool? isHidden,
    String? photoFilePath,
    bool removePhoto = false,
  }) async {
    if (photoFilePath != null && photoFilePath.isNotEmpty) {
      final formData = FormData.fromMap({
        if (categoryId != null) 'categoryId': categoryId.toString(),
        'name': ?name,
        if (price != null) 'price': price.toString(),
        if (isAvailable != null) 'isAvailable': isAvailable.toString(),
        if (isHidden != null) 'isHidden': isHidden.toString(),
        if (toppingIds != null) 'toppingIds': jsonEncode(toppingIds),
        'photo': await MultipartFile.fromFile(photoFilePath),
      });
      return _request(
        () => _dio.patch('/menus/$id', data: formData),
        (json) => SellerMenuItem.fromJson(json['menu'] as Map<String, dynamic>),
      );
    }

    return _request(
      () => _dio.patch(
        '/menus/$id',
        data: {
          'categoryId': ?categoryId,
          'name': ?name,
          'price': ?price,
          'isAvailable': ?isAvailable,
          'isHidden': ?isHidden,
          if (removePhoto) 'removePhoto': true,
          'toppingIds': ?toppingIds,
        },
      ),
      (json) => SellerMenuItem.fromJson(json['menu'] as Map<String, dynamic>),
    );
  }

  @override
  Future<DailyReportData> getDailyReport(String date) {
    return _request(
      () => _dio.get('/reports/daily', queryParameters: {'date': date}),
      DailyReportData.fromJson,
    );
  }
}
